/**
 * MarkerOverlayChannel reusing GET /api/captures/{id}/markers (L4).
 *
 * Capability: visualization workspace (Phase 2, C2-H).
 * Maps persisted capture markers through replay range bounds [rangeStartSec, rangeEndSec]
 * and optional syncOffsetUs (added to displayAtSeconds in seconds), coalescing concurrent
 * fetches and tagging sync_anchor:blink_pulse items explicitly.
 */

import type { CaptureApi, Marker } from "../capture-types";
import type { MarkerOverlayItem } from "./contracts";

export const BLINK_SYNC_ANCHOR_TAG = "sync_anchor:blink_pulse";

export interface MarkerQueryOptions {
  readonly captureId: string;
  readonly rangeStartSec?: number | null;
  readonly rangeEndSec?: number | null;
  readonly syncOffsetUs?: number;
}

export function mapCaptureMarkersToOverlay(
  captureId: string,
  markers: readonly Marker[],
  options: Omit<MarkerQueryOptions, "captureId"> = {},
): readonly MarkerOverlayItem[] {
  const startSec = options.rangeStartSec ?? null;
  const endSec = options.rangeEndSec ?? null;
  const rawOffsetUs = options.syncOffsetUs ?? 0;
  const syncOffsetSec = Number.isFinite(rawOffsetUs)
    ? rawOffsetUs / 1_000_000
    : 0;

  const items: MarkerOverlayItem[] = [];
  for (const m of markers) {
    if (startSec !== null && m.at_seconds < startSec) continue;
    if (endSec !== null && m.at_seconds > endSec) continue;
    const baseSec = startSec !== null ? m.at_seconds - startSec : m.at_seconds;
    const tags = m.tags ?? [];
    items.push({
      id: m.id,
      captureId,
      kind: m.kind,
      label: m.label,
      tags: [...tags],
      displayAtSeconds: baseSec + syncOffsetSec,
      originalAtSeconds: m.at_seconds,
      rangeId: m.range_id,
      revision: m.revision,
      isSyncAnchor: tags.includes(BLINK_SYNC_ANCHOR_TAG),
    });
  }
  items.sort((a, b) => a.displayAtSeconds - b.displayAtSeconds);
  return items;
}

export class MarkerOverlayChannel {
  private readonly captureApi: Pick<CaptureApi, "markers">;
  private readonly cache = new Map<string, readonly Marker[]>();
  private readonly inFlight = new Map<string, Promise<readonly Marker[]>>();

  constructor(captureApi: Pick<CaptureApi, "markers">) {
    this.captureApi = captureApi;
  }

  async loadOverlays(
    options: MarkerQueryOptions,
    forceRefresh = false,
  ): Promise<readonly MarkerOverlayItem[]> {
    let raw = forceRefresh ? undefined : this.cache.get(options.captureId);
    if (!raw) {
      let pending = forceRefresh
        ? undefined
        : this.inFlight.get(options.captureId);
      if (!pending) {
        pending = this.captureApi
          .markers(options.captureId)
          .then((result) => {
            this.cache.set(options.captureId, result);
            return result;
          })
          .finally(() => {
            this.inFlight.delete(options.captureId);
          });
        this.inFlight.set(options.captureId, pending);
      }
      raw = await pending;
    }
    return mapCaptureMarkersToOverlay(options.captureId, raw, options);
  }

  invalidate(captureId?: string): void {
    if (captureId) {
      this.cache.delete(captureId);
      this.inFlight.delete(captureId);
    } else {
      this.cache.clear();
      this.inFlight.clear();
    }
  }
}
