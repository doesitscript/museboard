/**
 * Config schema, validation, and contiguous-segment helpers for Plugin 03 (Waveform).
 */

import type { ConfigFieldSpec, MarkerOverlayItem } from "../../contracts";

export interface WaveformConfig extends Record<string, unknown> {
  readonly scaleUv: number;
  readonly windowSeconds: string;
  readonly detrendConstant: boolean;
  readonly showMarkers: boolean;
}

export const DEFAULT_WAVEFORM_CONFIG: WaveformConfig = {
  scaleUv: 200,
  windowSeconds: "5",
  detrendConstant: true,
  showMarkers: true,
};

export const TRACE_COLORS: readonly [number, number, number, number][] = [
  [0.09, 0.41, 0.37, 1],
  [0.18, 0.49, 0.72, 1],
  [0.78, 0.43, 0.16, 1],
  [0.52, 0.31, 0.68, 1],
];

export const TRACE_HEX = ["#16695e", "#2e7db8", "#c76e29", "#854fad"];

export const WAVEFORM_CONFIG_FIELDS: readonly ConfigFieldSpec[] = [
  {
    key: "scaleUv",
    label: "Fixed ±Scale",
    type: "number",
    min: 25,
    max: 1000,
    step: 25,
    unit: "µV",
  },
  {
    key: "windowSeconds",
    label: "Time Window",
    type: "enum",
    options: [
      { value: "2", label: "2 s" },
      { value: "5", label: "5 s" },
      { value: "10", label: "10 s" },
      { value: "30", label: "30 s" },
    ],
  },
  {
    key: "detrendConstant",
    label: "Constant Detrend (DC remove)",
    type: "boolean",
  },
  {
    key: "showMarkers",
    label: "Show Capture Markers",
    type: "boolean",
  },
];

export function validateWaveformConfig(raw: unknown): WaveformConfig {
  const o =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const scaleRaw = typeof o.scaleUv === "number" ? o.scaleUv : 200;
  const scaleUv = Number.isFinite(scaleRaw)
    ? Math.min(1000, Math.max(25, scaleRaw))
    : 200;
  const win =
    typeof o.windowSeconds === "string" &&
    ["2", "5", "10", "30"].includes(o.windowSeconds)
      ? o.windowSeconds
      : "5";
  return {
    scaleUv,
    windowSeconds: win,
    detrendConstant:
      typeof o.detrendConstant === "boolean" ? o.detrendConstant : true,
    showMarkers: typeof o.showMarkers === "boolean" ? o.showMarkers : true,
  };
}

export interface ContiguousSegment {
  readonly startIdx: number;
  readonly endIdx: number;
}

export function computeSegments(
  length: number,
  gapIndices: ReadonlySet<number>,
): readonly ContiguousSegment[] {
  if (length === 0) return [];
  const cuts = [...gapIndices]
    .filter((idx) => idx > 0 && idx < length)
    .sort((a, b) => a - b);
  const segs: ContiguousSegment[] = [];
  let start = 0;
  for (const cut of cuts) {
    if (cut - start >= 2) segs.push({ startIdx: start, endIdx: cut });
    start = cut;
  }
  if (length - start >= 2) segs.push({ startIdx: start, endIdx: length });
  return segs;
}

/**
 * Map a sample's elapsed coordinate into [0, 1] across the active time window
 * [windowStartSec, windowStartSec + windowDurationSec] so gaps preserve their
 * true elapsed width (F19).
 */
export function computeTimeXNormalized(
  elapsedSec: number,
  windowStartSec: number,
  windowDurationSec: number,
): number {
  const span = Math.max(1e-6, windowDurationSec);
  return (elapsedSec - windowStartSec) / span;
}

function buildPointMarkerNode(
  m: MarkerOverlayItem,
  windowStart: number,
  windowEnd: number,
  span: number,
): HTMLElement | null {
  if (m.displayAtSeconds < windowStart || m.displayAtSeconds > windowEnd) {
    return null;
  }
  const leftPct = Math.max(
    0,
    Math.min(100, ((m.displayAtSeconds - windowStart) / span) * 100),
  );
  const el = document.createElement("div");
  el.className = "viz-marker-point";
  el.dataset.markerId = m.id;
  el.dataset.markerKind = "point";
  el.style.left = `${leftPct.toFixed(2)}%`;
  el.title = `${m.label} @ ${m.displayAtSeconds.toFixed(2)}s`;
  const tag = document.createElement("span");
  tag.className = "viz-marker-label";
  tag.textContent = m.label;
  el.appendChild(tag);
  return el;
}

function buildRangeMarkerNode(
  rangeId: string,
  startMarker: MarkerOverlayItem,
  endMarker: MarkerOverlayItem | undefined,
  windowStart: number,
  windowEnd: number,
): HTMLElement | null {
  const span = windowEnd - windowStart;
  const rawStart = startMarker.displayAtSeconds;
  const rawEnd = endMarker ? endMarker.displayAtSeconds : windowEnd;
  const clampedStart = Math.max(windowStart, rawStart);
  const clampedEnd = Math.min(windowEnd, rawEnd);
  if (
    clampedEnd <= windowStart ||
    clampedStart >= windowEnd ||
    clampedEnd < clampedStart
  ) {
    return null;
  }
  const leftPct = Math.max(
    0,
    Math.min(100, ((clampedStart - windowStart) / span) * 100),
  );
  const widthPct = Math.max(
    0.5,
    Math.min(100 - leftPct, ((clampedEnd - clampedStart) / span) * 100),
  );
  const el = document.createElement("div");
  el.className = "viz-marker-range";
  el.dataset.markerId = rangeId;
  el.dataset.markerKind = "range";
  el.style.left = `${leftPct.toFixed(2)}%`;
  el.style.width = `${widthPct.toFixed(2)}%`;
  el.title = `${startMarker.label} (${rawStart.toFixed(2)}s–${rawEnd.toFixed(2)}s)`;
  const tag = document.createElement("span");
  tag.className = "viz-marker-label";
  tag.textContent = startMarker.label;
  el.appendChild(tag);
  return el;
}

/**
 * Render positioned point and paired range marker overlays aligned to the
 * waveform's active [windowStart, windowEnd] elapsed-time axis (F19).
 */
export function renderMarkerOverlayNodes(
  overlayEl: HTMLElement,
  markers: readonly MarkerOverlayItem[],
  windowStart: number,
  windowEnd: number,
  showMarkers: boolean,
): void {
  if (!showMarkers || markers.length === 0 || windowEnd <= windowStart) {
    overlayEl.replaceChildren();
    return;
  }
  const span = windowEnd - windowStart;
  const nodes: HTMLElement[] = [];
  const rangeStarts = new Map<string, MarkerOverlayItem>();
  const rangeEnds = new Map<string, MarkerOverlayItem>();

  for (const m of markers) {
    if (m.kind === "range_start" && m.rangeId) {
      rangeStarts.set(m.rangeId, m);
    } else if (m.kind === "range_end" && m.rangeId) {
      rangeEnds.set(m.rangeId, m);
    } else if (m.kind === "point") {
      const node = buildPointMarkerNode(m, windowStart, windowEnd, span);
      if (node) nodes.push(node);
    }
  }
  for (const [rangeId, startMarker] of rangeStarts) {
    const node = buildRangeMarkerNode(
      rangeId,
      startMarker,
      rangeEnds.get(rangeId),
      windowStart,
      windowEnd,
    );
    if (node) nodes.push(node);
  }
  overlayEl.replaceChildren(...nodes);
}

/** Trim elapsedSecs, channel buffers, and gap indices to the active time window. */
export function trimWaveformHistory(
  elapsedSecs: number[],
  buffers: number[][],
  gapIndices: Set<number>,
  windowDurationSec: number,
  maxPoints: number,
): Set<number> {
  const len = elapsedSecs.length;
  if (len === 0) return gapIndices;
  const winStart = (elapsedSecs.at(-1) ?? 0) - windowDurationSec;
  let drop = 0;
  while (drop < len - 1 && elapsedSecs[drop] < winStart) {
    drop += 1;
  }
  if (len - drop > maxPoints) {
    drop = len - maxPoints;
  }
  if (drop <= 0) return gapIndices;
  elapsedSecs.splice(0, drop);
  for (const buf of buffers) {
    buf.splice(0, drop);
  }
  if (gapIndices.size === 0) return gapIndices;
  const shifted = new Set<number>();
  for (const g of gapIndices) {
    if (g >= drop) shifted.add(g - drop);
  }
  return shifted;
}
