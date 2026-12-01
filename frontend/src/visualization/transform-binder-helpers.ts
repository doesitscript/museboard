/**
 * Pure grouping, signature, retry classification, and token helpers for TransformBinder.
 */

import { ApiHttpError } from "../api";
import type {
  ChannelProjectionSpec,
  StreamSubscriptionRequest,
} from "./contracts";

export interface BoundRoute {
  readonly deliverySlotId: string;
  readonly outputId: string;
  readonly projection: ChannelProjectionSpec;
  readonly sourceLabel: string;
}

export interface GroupedRequest {
  readonly subscriptionKey: string;
  readonly primary: StreamSubscriptionRequest;
  readonly backendSignature: string;
  readonly routes: readonly BoundRoute[];
  readonly routesSignature: string;
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort((a, b) => a.localeCompare(b));
  const pairs = keys.map(
    (k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`,
  );
  return `{${pairs.join(",")}}`;
}

export function projectionKey(projection: ChannelProjectionSpec): string {
  const ch =
    projection.channels === "ALL" ? "ALL" : [...projection.channels].join(",");
  return `${projection.aggregationKind}:${ch}`;
}

export function backendSignatureOf(req: StreamSubscriptionRequest): string {
  if (req.mode === "direct") {
    return `direct:${req.streamOutputKey}:${req.outputId}`;
  }
  return [
    "transform",
    `${req.transformId}@${req.transformVersion}`,
    stableStringify(req.inputBindings),
    stableStringify(req.params),
  ].join("|");
}

export function routesSignatureOf(routes: readonly BoundRoute[]): string {
  return routes
    .map(
      (r) => `${r.deliverySlotId}:${r.outputId}:${projectionKey(r.projection)}`,
    )
    .sort((a, b) => a.localeCompare(b))
    .join("|");
}

export function isRetriableError(err: unknown): boolean {
  if (err instanceof ApiHttpError) {
    return !(err.status >= 400 && err.status < 500 && err.status !== 429);
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/HTTP 4\d\d/.test(msg)) return false;
  return !/mismatch|released|invalid|unknown|incompatible/i.test(msg);
}

let fallbackCounter = 0;
export function defaultToken(): string {
  fallbackCounter += 1;
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `tok-${String(Date.now())}-${String(fallbackCounter)}`;
}

export function groupSubscriptions(
  requests: readonly StreamSubscriptionRequest[],
  sourceLabels: Readonly<Record<string, string>>,
): readonly GroupedRequest[] {
  const grouped = new Map<
    string,
    { primary: StreamSubscriptionRequest; sig: string; routes: BoundRoute[] }
  >();

  for (const req of requests) {
    const sig = backendSignatureOf(req);
    const projection: ChannelProjectionSpec =
      req.mode === "direct"
        ? req.projection
        : (req.outputProjection ?? {
            channels: "ALL",
            aggregationKind: "multi_channel_independent",
          });
    const label =
      sourceLabels[req.deliverySlotId] ||
      sourceLabels[req.subscriptionKey] ||
      (req.mode === "direct" ? req.streamOutputKey : req.transformId);
    const route: BoundRoute = {
      deliverySlotId: req.deliverySlotId,
      outputId: req.outputId,
      projection,
      sourceLabel: label,
    };

    const existing = grouped.get(req.subscriptionKey);
    if (!existing) {
      grouped.set(req.subscriptionKey, { primary: req, sig, routes: [route] });
      continue;
    }
    if (req.mode !== "transform" || existing.sig !== sig) {
      throw new Error(
        `Conflicting subscriptions sharing subscriptionKey '${req.subscriptionKey}'`,
      );
    }
    existing.routes.push(route);
  }

  return [...grouped.entries()].map(([subscriptionKey, entry]) => ({
    subscriptionKey,
    primary: entry.primary,
    backendSignature: entry.sig,
    routes: entry.routes,
    routesSignature: routesSignatureOf(entry.routes),
  }));
}
