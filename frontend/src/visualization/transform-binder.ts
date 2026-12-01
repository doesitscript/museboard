/**
 * Declarative TransformBinder implementing C3-A, C3-B, and C4-A lease lifecycle
 * (H1, H2, H3, H4, H5, M2, L2).
 */

import type {
  ChannelProjectionSpec,
  ResetEvent,
  ResolvedSlotMeta,
  StreamSubscriptionRequest,
  VisualizationApi,
} from "./contracts";
import {
  defaultToken,
  groupSubscriptions,
  isRetriableError,
  routesSignatureOf,
  type BoundRoute,
  type GroupedRequest,
} from "./transform-binder-helpers";

export type { BoundRoute } from "./transform-binder-helpers";

export interface BoundSlotLease {
  readonly subscriptionKey: string;
  readonly deliverySlotId: string;
  readonly mode: "direct" | "transform";
  readonly backendSignature: string;
  readonly leaseId: string;
  readonly streamOutputKey: string;
  readonly outputId: string;
  readonly streamEpoch: number;
  readonly projection: ChannelProjectionSpec;
  readonly sourceLabel: string;
  readonly routes: readonly BoundRoute[];
}

export interface TransformBinderCallbacks {
  readonly onSlotActivated: (
    lease: BoundSlotLease,
    paneBindingRevision: number,
    resetEvents: readonly ResetEvent[],
  ) => void;
  readonly onSlotDeactivated: (
    deliverySlotId: string,
    leaseId?: string,
  ) => void;
  readonly onProjectionSwapped: (
    lease: BoundSlotLease,
    paneBindingRevision: number,
    resetEvent: ResetEvent,
  ) => void;
  readonly onBindingsChange: (
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
    paneBindingRevision: number,
  ) => void;
  readonly onBindingError?: (deliverySlotId: string, message: string) => void;
}

export interface TransformBinderOptions {
  readonly maxTransientRetries?: number;
  readonly tokenGenerator?: () => string;
}

export class TransformBinder {
  private readonly api: VisualizationApi;
  private readonly clientId: string;
  private readonly paneId: string;
  private readonly callbacks: TransformBinderCallbacks;
  private readonly maxTransientRetries: number;
  private readonly tokenGenerator: () => string;

  private readonly activeByKey = new Map<string, BoundSlotLease>();
  private readonly latestAttemptByKey = new Map<string, number>();
  private readonly inFlightByKey = new Map<
    string,
    {
      readonly sig: string;
      readonly routesSig: string;
      readonly promise: Promise<void>;
    }
  >();
  private readonly allKnownSlots = new Set<string>();
  private paneBindingRevision = 0;
  private attemptCounter = 0;
  private disposed = false;

  constructor(
    api: VisualizationApi,
    clientId: string,
    paneId: string,
    callbacks: TransformBinderCallbacks,
    options: TransformBinderOptions = {},
  ) {
    this.api = api;
    this.clientId = clientId;
    this.paneId = paneId;
    this.callbacks = callbacks;
    this.maxTransientRetries = options.maxTransientRetries ?? 1;
    this.tokenGenerator = options.tokenGenerator ?? defaultToken;
  }

  getRevision(): number {
    return this.paneBindingRevision;
  }

  getActiveLeases(): readonly BoundSlotLease[] {
    return [...this.activeByKey.values()];
  }

  getResolvedMeta(): Readonly<Record<string, ResolvedSlotMeta | null>> {
    const out: Record<string, ResolvedSlotMeta | null> = {};
    for (const slotId of this.allKnownSlots) {
      out[slotId] = null;
    }
    for (const lease of this.activeByKey.values()) {
      for (const route of lease.routes) {
        out[route.deliverySlotId] = {
          deliverySlotId: route.deliverySlotId,
          sourceLabel: route.sourceLabel,
          streamOutputKey: lease.streamOutputKey,
          outputId: route.outputId,
          projection: route.projection,
          streamEpoch: lease.streamEpoch,
        };
      }
    }
    return out;
  }

  async reconcile(
    requests: readonly StreamSubscriptionRequest[],
    sourceLabels: Readonly<Record<string, string>> = {},
  ): Promise<void> {
    if (this.disposed) return;

    const groups = groupSubscriptions(requests, sourceLabels);
    const desiredKeys = new Set<string>();
    const tasks: Promise<void>[] = [];

    for (const group of groups) {
      desiredKeys.add(group.subscriptionKey);
      for (const route of group.routes) {
        this.allKnownSlots.add(route.deliverySlotId);
      }
      tasks.push(this.reconcileGroup(group));
    }

    for (const key of [...this.latestAttemptByKey.keys()]) {
      if (desiredKeys.has(key) || this.activeByKey.has(key)) continue;
      this.attemptCounter += 1;
      this.latestAttemptByKey.set(key, this.attemptCounter);
      this.inFlightByKey.delete(key);
    }

    const removals: Promise<void>[] = [];
    for (const [key, existing] of [...this.activeByKey.entries()]) {
      if (desiredKeys.has(key)) continue;
      this.attemptCounter += 1;
      this.latestAttemptByKey.set(key, this.attemptCounter);
      this.inFlightByKey.delete(key);
      this.activeByKey.delete(key);
      this.paneBindingRevision += 1;
      for (const route of existing.routes) {
        this.callbacks.onSlotDeactivated(
          route.deliverySlotId,
          existing.leaseId,
        );
      }
      this.callbacks.onBindingsChange(
        this.getResolvedMeta(),
        this.paneBindingRevision,
      );
      removals.push(this.safeReleaseLease(existing.leaseId));
    }

    await Promise.all([...tasks, ...removals]);
  }

  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    for (const key of this.latestAttemptByKey.keys()) {
      this.attemptCounter += 1;
      this.latestAttemptByKey.set(key, this.attemptCounter);
    }
    this.inFlightByKey.clear();
    const toRelease = [...this.activeByKey.values()];
    this.activeByKey.clear();
    for (const lease of toRelease) {
      for (const route of lease.routes) {
        this.callbacks.onSlotDeactivated(route.deliverySlotId, lease.leaseId);
      }
    }
    await Promise.all(
      toRelease.map((lease) => this.safeReleaseLease(lease.leaseId)),
    );
  }

  private isAttemptStale(subscriptionKey: string, attemptSeq: number): boolean {
    return (
      this.disposed ||
      this.latestAttemptByKey.get(subscriptionKey) !== attemptSeq
    );
  }

  private async reconcileGroup(group: GroupedRequest): Promise<void> {
    const existing = this.activeByKey.get(group.subscriptionKey);
    const existingRoutesSig = existing
      ? routesSignatureOf(existing.routes)
      : null;

    if (
      existing?.backendSignature === group.backendSignature &&
      existingRoutesSig === group.routesSignature
    ) {
      this.attemptCounter += 1;
      this.latestAttemptByKey.set(group.subscriptionKey, this.attemptCounter);
      this.inFlightByKey.delete(group.subscriptionKey);
      return;
    }

    if (
      group.primary.mode === "direct" &&
      existing?.backendSignature === group.backendSignature
    ) {
      this.attemptCounter += 1;
      this.latestAttemptByKey.set(group.subscriptionKey, this.attemptCounter);
      this.inFlightByKey.delete(group.subscriptionKey);
      this.applyDirectProjectionSwap(group, existing);
      return;
    }

    const inFlight = this.inFlightByKey.get(group.subscriptionKey);
    if (
      inFlight?.sig === group.backendSignature &&
      inFlight.routesSig === group.routesSignature
    ) {
      await inFlight.promise;
      return;
    }

    const promise = this.acquireAndCommit(group);
    this.inFlightByKey.set(group.subscriptionKey, {
      sig: group.backendSignature,
      routesSig: group.routesSignature,
      promise,
    });
    try {
      await promise;
    } finally {
      if (this.inFlightByKey.get(group.subscriptionKey)?.promise === promise) {
        this.inFlightByKey.delete(group.subscriptionKey);
      }
    }
  }

  private applyDirectProjectionSwap(
    group: GroupedRequest,
    existing: BoundSlotLease,
  ): void {
    const route = group.routes[0];
    this.paneBindingRevision += 1;
    const updated: BoundSlotLease = {
      ...existing,
      projection: route.projection,
      sourceLabel: route.sourceLabel,
      routes: group.routes,
    };
    this.activeByKey.set(group.subscriptionKey, updated);
    const resetEvent: ResetEvent = {
      scope: {
        kind: "pane_binding",
        paneBindingRevision: this.paneBindingRevision,
        deliverySlotId: route.deliverySlotId,
      },
      reason: "config_change",
      loopEpoch: null,
      playbackPositionSec: null,
    };
    this.callbacks.onProjectionSwapped(
      updated,
      this.paneBindingRevision,
      resetEvent,
    );
    this.callbacks.onBindingsChange(
      this.getResolvedMeta(),
      this.paneBindingRevision,
    );
  }

  private async acquireAndCommit(group: GroupedRequest): Promise<void> {
    this.attemptCounter += 1;
    const attemptSeq = this.attemptCounter;
    this.latestAttemptByKey.set(group.subscriptionKey, attemptSeq);
    const acquisitionToken = `${String(this.paneBindingRevision + 1)}:${this.tokenGenerator()}`;

    let acquired: {
      readonly leaseId: string;
      readonly streamOutputKey: string;
      readonly streamEpoch: number;
    } | null;
    try {
      acquired = await this.acquireWithRetry(
        group.primary,
        acquisitionToken,
        attemptSeq,
      );
    } catch (reason: unknown) {
      await this.handleFailedAcquisition(group, attemptSeq, reason);
      return;
    }

    if (!acquired) return;
    if (this.isAttemptStale(group.subscriptionKey, attemptSeq)) {
      await this.safeReleaseLease(acquired.leaseId);
      return;
    }

    const superseded = this.activeByKey.get(group.subscriptionKey);
    this.paneBindingRevision += 1;
    const primaryRoute = group.routes[0];
    const committed: BoundSlotLease = {
      subscriptionKey: group.subscriptionKey,
      deliverySlotId: primaryRoute.deliverySlotId,
      mode: group.primary.mode,
      backendSignature: group.backendSignature,
      leaseId: acquired.leaseId,
      streamOutputKey: acquired.streamOutputKey,
      outputId: primaryRoute.outputId,
      streamEpoch: acquired.streamEpoch,
      projection: primaryRoute.projection,
      sourceLabel: primaryRoute.sourceLabel,
      routes: group.routes,
    };
    const resetEvents: ResetEvent[] = group.routes.map((r) => ({
      scope: {
        kind: "pane_binding",
        paneBindingRevision: this.paneBindingRevision,
        deliverySlotId: r.deliverySlotId,
      },
      reason: superseded ? "source_switch" : "config_change",
      loopEpoch: null,
      playbackPositionSec: null,
    }));

    this.activeByKey.set(group.subscriptionKey, committed);
    this.callbacks.onSlotActivated(
      committed,
      this.paneBindingRevision,
      resetEvents,
    );
    this.callbacks.onBindingsChange(
      this.getResolvedMeta(),
      this.paneBindingRevision,
    );

    if (superseded && superseded.leaseId !== committed.leaseId) {
      await this.safeReleaseLease(superseded.leaseId);
    }
  }

  private async handleFailedAcquisition(
    group: GroupedRequest,
    attemptSeq: number,
    reason: unknown,
  ): Promise<void> {
    if (this.isAttemptStale(group.subscriptionKey, attemptSeq)) return;
    const msg =
      reason instanceof Error ? reason.message : "Failed to bind stream";

    const prior = this.activeByKey.get(group.subscriptionKey);
    if (prior) {
      this.activeByKey.delete(group.subscriptionKey);
      this.paneBindingRevision += 1;
      for (const route of prior.routes) {
        this.callbacks.onSlotDeactivated(route.deliverySlotId, prior.leaseId);
      }
      this.callbacks.onBindingsChange(
        this.getResolvedMeta(),
        this.paneBindingRevision,
      );
      await this.safeReleaseLease(prior.leaseId);
    }

    for (const route of group.routes) {
      this.callbacks.onBindingError?.(route.deliverySlotId, msg);
    }
  }

  private async acquireWithRetry(
    req: StreamSubscriptionRequest,
    acquisitionToken: string,
    attemptSeq: number,
  ): Promise<{
    readonly leaseId: string;
    readonly streamOutputKey: string;
    readonly streamEpoch: number;
  } | null> {
    let lastError: unknown = null;
    for (let attempt = 0; attempt <= this.maxTransientRetries; attempt += 1) {
      if (this.isAttemptStale(req.subscriptionKey, attemptSeq)) return null;
      try {
        return await this.sendAcquireOnce(req, acquisitionToken);
      } catch (err: unknown) {
        lastError = err;
        if (this.isAttemptStale(req.subscriptionKey, attemptSeq)) return null;
        if (attempt >= this.maxTransientRetries || !isRetriableError(err)) {
          throw err;
        }
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("Stream acquisition failed");
  }

  private async sendAcquireOnce(
    req: StreamSubscriptionRequest,
    acquisitionToken: string,
  ): Promise<{
    readonly leaseId: string;
    readonly streamOutputKey: string;
    readonly streamEpoch: number;
  }> {
    if (req.mode === "direct") {
      const reply = await this.api.acquireLease({
        client_id: this.clientId,
        pane_id: this.paneId,
        subscription_key: req.subscriptionKey,
        acquisition_token: acquisitionToken,
        stream_output_key: req.streamOutputKey,
        output_id: req.outputId,
        projection: req.projection,
      });
      return {
        leaseId: reply.lease_id,
        streamOutputKey: reply.stream_output_key,
        streamEpoch: reply.stream_epoch,
      };
    }
    const wireBindings: Record<
      string,
      {
        readonly stream_output_key: string;
        readonly output_id: string;
        readonly projection: ChannelProjectionSpec;
      }
    > = {};
    for (const [slotName, binding] of Object.entries(req.inputBindings)) {
      wireBindings[slotName] = {
        stream_output_key: binding.streamOutputKey,
        output_id: binding.outputId,
        projection: binding.projection,
      };
    }
    const reply = await this.api.createTransformInstance({
      client_id: this.clientId,
      pane_id: this.paneId,
      subscription_key: req.subscriptionKey,
      acquisition_token: acquisitionToken,
      transform_id: req.transformId,
      transform_version: req.transformVersion,
      input_bindings: wireBindings,
      params: req.params,
    });
    return {
      leaseId: reply.lease_id,
      streamOutputKey: reply.stream_output_key,
      streamEpoch: reply.stream_epoch,
    };
  }

  private async safeReleaseLease(leaseId: string): Promise<void> {
    try {
      await this.api.releaseLease(leaseId);
    } catch {
      // Idempotent best-effort cleanup on teardown/stale responses.
    }
  }
}
