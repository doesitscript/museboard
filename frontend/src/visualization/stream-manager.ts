/**
 * Lease-bound visualization WebSocket stream hub (H1, M3, M6).
 *
 * Capability: visualization workspace (Phase 2, C3-A, C3-B, C3-C).
 * - Supports both single-output direct slots and multi-output multiplexed leases
 *   sharing ONE WebSocket (`?lease_id=...&outputs=a,b,c`) per backend lease.
 * - Enforces per-slot streamEpoch filtering across data/status/reset/end envelopes.
 * - Isolates subscriber_ws drop/status notices without bumping upstream epochs.
 * - Applies deterministic client-side channel projection on direct TimeSeriesFrame slots.
 */

import type {
  ChannelProjectionSpec,
  DataIngestEvent,
  IncompatibleInputError,
  ResetEvent,
  SlotReadinessState,
  StreamEnvelope,
  TypedSignalFrame,
  VisualizationApi,
} from "./contracts";
import { projectTimeSeriesFrame } from "./math/scaling";

export interface StreamSlotAttachment {
  readonly deliverySlotId: string;
  readonly streamOutputKey: string;
  readonly leaseId: string;
  readonly outputId: string;
  readonly initialStreamEpoch: number;
  readonly paneBindingRevision: number;
  readonly clientProjection: ChannelProjectionSpec | null;
}

export interface MultiplexedLeaseAttachment {
  readonly streamOutputKey: string;
  readonly leaseId: string;
  readonly initialStreamEpoch: number;
  readonly paneBindingRevision: number;
  readonly routes: readonly {
    readonly deliverySlotId: string;
    readonly outputId: string;
    readonly clientProjection: ChannelProjectionSpec | null;
  }[];
}

export interface StreamManagerCallbacks {
  readonly onIngest: (event: DataIngestEvent) => void;
  readonly onReset: (event: ResetEvent) => void;
  readonly onError?: (deliverySlotId: string, message: string) => void;
  readonly onClose?: (deliverySlotId: string, code?: number) => void;
}

interface SlotRouteState {
  readonly deliverySlotId: string;
  readonly outputId: string;
  expectedEpoch: number;
  paneBindingRevision: number;
  clientProjection: ChannelProjectionSpec | null;
}

interface ActiveLeaseSocket {
  readonly leaseId: string;
  readonly streamOutputKey: string;
  readonly routesBySlot: Map<string, SlotRouteState>;
  readonly slotByOutputId: Map<string, SlotRouteState>;
  unsubscribe: () => void;
}

export class StreamManager {
  private readonly api: VisualizationApi;
  private readonly callbacks: StreamManagerCallbacks;
  private readonly socketsByLease = new Map<string, ActiveLeaseSocket>();
  private readonly leaseBySlot = new Map<string, string>();
  private disposed = false;

  constructor(api: VisualizationApi, callbacks: StreamManagerCallbacks) {
    this.api = api;
    this.callbacks = callbacks;
  }

  getExpectedEpoch(deliverySlotId: string): number | null {
    const leaseId = this.leaseBySlot.get(deliverySlotId);
    if (!leaseId) return null;
    return (
      this.socketsByLease.get(leaseId)?.routesBySlot.get(deliverySlotId)
        ?.expectedEpoch ?? null
    );
  }

  getSlotEpochs(): Readonly<Record<string, number>> {
    const out: Record<string, number> = {};
    for (const sock of this.socketsByLease.values()) {
      for (const [slotId, route] of sock.routesBySlot) {
        out[slotId] = route.expectedEpoch;
      }
    }
    return out;
  }

  attachSlot(attachment: StreamSlotAttachment): void {
    this.attachLease({
      streamOutputKey: attachment.streamOutputKey,
      leaseId: attachment.leaseId,
      initialStreamEpoch: attachment.initialStreamEpoch,
      paneBindingRevision: attachment.paneBindingRevision,
      routes: [
        {
          deliverySlotId: attachment.deliverySlotId,
          outputId: attachment.outputId,
          clientProjection: attachment.clientProjection,
        },
      ],
    });
  }

  /**
   * Attach one or more delivery slots to a single backend lease over ONE
   * multiplexed WebSocket (H1: e.g. Dual Delta outputs sharing 1 lease).
   */
  attachLease(attachment: MultiplexedLeaseAttachment): void {
    if (this.disposed || attachment.routes.length === 0) return;

    // Detach any prior socket for this leaseId or any target deliverySlotId.
    this.detachLease(attachment.leaseId);
    for (const r of attachment.routes) {
      this.detachSlot(r.deliverySlotId);
    }

    const routesBySlot = new Map<string, SlotRouteState>();
    const slotByOutputId = new Map<string, SlotRouteState>();
    const outputs: string[] = [];

    for (const r of attachment.routes) {
      const routeState: SlotRouteState = {
        deliverySlotId: r.deliverySlotId,
        outputId: r.outputId,
        expectedEpoch: attachment.initialStreamEpoch,
        paneBindingRevision: attachment.paneBindingRevision,
        clientProjection: r.clientProjection,
      };
      routesBySlot.set(r.deliverySlotId, routeState);
      slotByOutputId.set(r.outputId, routeState);
      this.leaseBySlot.set(r.deliverySlotId, attachment.leaseId);
      if (!outputs.includes(r.outputId)) outputs.push(r.outputId);
    }

    const socketState: ActiveLeaseSocket = {
      leaseId: attachment.leaseId,
      streamOutputKey: attachment.streamOutputKey,
      routesBySlot,
      slotByOutputId,
      unsubscribe: () => undefined,
    };
    this.socketsByLease.set(attachment.leaseId, socketState);

    const unsub = this.api.subscribeStream(
      attachment.streamOutputKey,
      attachment.leaseId,
      outputs,
      {
        onEnvelope: (envelope) => {
          this.handleEnvelope(socketState, envelope);
        },
        onError: (message) => {
          if (this.socketsByLease.get(socketState.leaseId) !== socketState) {
            return;
          }
          for (const route of socketState.routesBySlot.values()) {
            this.callbacks.onError?.(route.deliverySlotId, message);
            this.emitStatus(socketState, route, {
              slotState: "error",
              error: message,
            });
          }
        },
        onClose: (event) => {
          if (this.socketsByLease.get(socketState.leaseId) !== socketState) {
            return;
          }
          const code = event?.code ?? 1000;
          const abnormal =
            code === 4404 || code === 4422 || (code !== 1000 && code !== 1005);
          const routes = [...socketState.routesBySlot.values()];
          this.removeSocketState(socketState);
          for (const route of routes) {
            if (abnormal) {
              const reason =
                event?.reason && event.reason.length > 0
                  ? event.reason
                  : `Stream closed (code ${String(code)})`;
              this.emitStatus(socketState, route, {
                slotState: "error",
                error: reason,
              });
            }
            this.callbacks.onClose?.(route.deliverySlotId, code);
          }
        },
      },
    );

    // Guard against synchronous unsubscribe re-entrancy inside subscribeStream (M6).
    if (this.isSocketDetached(socketState)) {
      unsub();
      return;
    }
    socketState.unsubscribe = unsub;
  }

  private isSocketDetached(socketState: ActiveLeaseSocket): boolean {
    return (
      this.disposed ||
      this.socketsByLease.get(socketState.leaseId) !== socketState
    );
  }

  /**
   * Swap client-side channel projection on an already-attached direct slot
   * without reconnecting the WebSocket or disturbing sibling slots (C3-A).
   */
  updateClientProjection(
    deliverySlotId: string,
    projection: ChannelProjectionSpec,
    paneBindingRevision: number,
  ): boolean {
    const leaseId = this.leaseBySlot.get(deliverySlotId);
    if (!leaseId) return false;
    const route = this.socketsByLease
      .get(leaseId)
      ?.routesBySlot.get(deliverySlotId);
    if (!route) return false;
    route.clientProjection = projection;
    route.paneBindingRevision = paneBindingRevision;
    return true;
  }

  detachSlot(deliverySlotId: string): void {
    const leaseId = this.leaseBySlot.get(deliverySlotId);
    if (!leaseId) return;
    this.leaseBySlot.delete(deliverySlotId);
    const sock = this.socketsByLease.get(leaseId);
    if (!sock) return;
    const route = sock.routesBySlot.get(deliverySlotId);
    if (route) {
      sock.routesBySlot.delete(deliverySlotId);
      if (sock.slotByOutputId.get(route.outputId) === route) {
        sock.slotByOutputId.delete(route.outputId);
      }
    }
    if (sock.routesBySlot.size === 0) {
      this.socketsByLease.delete(leaseId);
      sock.unsubscribe();
    }
  }

  detachLease(leaseId: string): void {
    const sock = this.socketsByLease.get(leaseId);
    if (!sock) return;
    this.removeSocketState(sock);
    sock.unsubscribe();
  }

  dispose(): void {
    this.disposed = true;
    const all = [...this.socketsByLease.values()];
    this.socketsByLease.clear();
    this.leaseBySlot.clear();
    for (const sock of all) {
      sock.unsubscribe();
    }
  }

  private removeSocketState(sock: ActiveLeaseSocket): void {
    this.socketsByLease.delete(sock.leaseId);
    for (const slotId of sock.routesBySlot.keys()) {
      if (this.leaseBySlot.get(slotId) === sock.leaseId) {
        this.leaseBySlot.delete(slotId);
      }
    }
  }

  private handleEnvelope(
    sock: ActiveLeaseSocket,
    envelope: StreamEnvelope,
  ): void {
    if (this.isSocketDetached(sock)) return;
    if (envelope.streamOutputKey !== sock.streamOutputKey) return;

    if (envelope.envelopeType === "reset") {
      this.handleResetBroadcast(sock, envelope);
      return;
    }
    if (envelope.envelopeType === "end") {
      this.handleEndBroadcast(sock, envelope.streamEpoch);
      return;
    }

    const route = sock.slotByOutputId.get(envelope.outputId);
    if (!route || envelope.streamEpoch < route.expectedEpoch) return;

    if (envelope.envelopeType === "status") {
      if (envelope.scope === "upstream_stream") {
        this.advanceUpstreamEpochIfNeeded(sock, route, envelope.streamEpoch);
      }
      this.emitStatus(sock, route, {
        slotState: envelope.slotState,
        error:
          envelope.slotState === "error"
            ? (envelope.detail ?? envelope.reason)
            : null,
        processorDropCount: envelope.processorDropCount,
        subscriberDropCount: envelope.subscriberDropCount,
      });
      return;
    }

    this.advanceUpstreamEpochIfNeeded(sock, route, envelope.streamEpoch);
    this.handleDataPayload(sock, route, envelope.payload);
  }

  private handleResetBroadcast(
    sock: ActiveLeaseSocket,
    envelope: Extract<StreamEnvelope, { readonly envelopeType: "reset" }>,
  ): void {
    for (const route of sock.routesBySlot.values()) {
      if (envelope.streamEpoch < route.expectedEpoch) continue;
      this.handleResetForRoute(sock, route, envelope);
    }
  }

  private handleEndBroadcast(
    sock: ActiveLeaseSocket,
    streamEpoch: number,
  ): void {
    for (const route of sock.routesBySlot.values()) {
      if (streamEpoch < route.expectedEpoch) continue;
      this.advanceUpstreamEpochIfNeeded(sock, route, streamEpoch);
      this.emitStatus(sock, route, { slotState: "ended" });
    }
  }

  private advanceUpstreamEpochIfNeeded(
    sock: ActiveLeaseSocket,
    route: SlotRouteState,
    incomingEpoch: number,
  ): void {
    if (incomingEpoch <= route.expectedEpoch) return;
    route.expectedEpoch = incomingEpoch;
    this.callbacks.onReset({
      scope: {
        kind: "stream",
        deliverySlotId: route.deliverySlotId,
        streamOutputKey: sock.streamOutputKey,
        streamEpoch: route.expectedEpoch,
      },
      reason: "source_discontinuity",
      loopEpoch: null,
      playbackPositionSec: null,
    });
  }

  private handleResetForRoute(
    sock: ActiveLeaseSocket,
    route: SlotRouteState,
    envelope: Extract<StreamEnvelope, { readonly envelopeType: "reset" }>,
  ): void {
    if (envelope.scope === "subscriber_ws") {
      // Subscriber-local drop MUST NOT bump upstream expectedEpoch (C3-C).
      this.callbacks.onReset({
        scope: {
          kind: "subscriber_ws",
          deliverySlotId: route.deliverySlotId,
          subscriberDropCount: envelope.subscriberDropCount,
        },
        reason: envelope.reason,
        loopEpoch: null,
        playbackPositionSec: null,
      });
      return;
    }

    route.expectedEpoch = envelope.streamEpoch;
    this.callbacks.onReset({
      scope: {
        kind: "stream",
        deliverySlotId: route.deliverySlotId,
        streamOutputKey: sock.streamOutputKey,
        streamEpoch: route.expectedEpoch,
      },
      reason: envelope.reason,
      loopEpoch: envelope.loopEpoch,
      playbackPositionSec: envelope.playbackPositionSec,
    });
  }

  private handleDataPayload(
    sock: ActiveLeaseSocket,
    route: SlotRouteState,
    payload: TypedSignalFrame,
  ): void {
    let delivered: TypedSignalFrame = payload;
    if (route.clientProjection && payload.kind === "time_series") {
      try {
        delivered = projectTimeSeriesFrame(payload, route.clientProjection);
      } catch (reason: unknown) {
        const err: IncompatibleInputError = {
          code: "missing_channel",
          slotId: route.deliverySlotId,
          expected:
            route.clientProjection.channels === "ALL"
              ? "ALL"
              : route.clientProjection.channels.join(","),
          actual: payload.channels.map((c) => c.channelId).join(","),
          message: reason instanceof Error ? reason.message : "Missing channel",
        };
        this.emitStatus(sock, route, { slotState: "incompatible", error: err });
        return;
      }
    }

    this.callbacks.onIngest({
      paneBindingRevision: route.paneBindingRevision,
      deliverySlotId: route.deliverySlotId,
      streamOutputKey: sock.streamOutputKey,
      streamEpoch: route.expectedEpoch,
      slotState: "ready",
      frame: delivered,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
  }

  private emitStatus(
    sock: ActiveLeaseSocket,
    route: SlotRouteState,
    opts: {
      readonly slotState: SlotReadinessState;
      readonly error?: IncompatibleInputError | string | null;
      readonly processorDropCount?: number;
      readonly subscriberDropCount?: number;
    },
  ): void {
    this.callbacks.onIngest({
      paneBindingRevision: route.paneBindingRevision,
      deliverySlotId: route.deliverySlotId,
      streamOutputKey: sock.streamOutputKey,
      streamEpoch: route.expectedEpoch,
      slotState: opts.slotState,
      frame: null,
      error: opts.error ?? null,
      processorDropCount: opts.processorDropCount ?? 0,
      subscriberDropCount: opts.subscriberDropCount ?? 0,
    });
  }
}
