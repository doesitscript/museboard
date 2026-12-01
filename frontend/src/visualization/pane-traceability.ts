/**
 * Per-input traceability & metadata disclosure builder for the ⓘ popover (UD-02, C15-C, C16-D).
 *
 * Provides both concise single-line summary entries AND complete untruncated per-input
 * details (all markers/tags/ranges, loading/error vs empty distinction, selected vs
 * effective vs current coordinates, slot state, and derived upstream lineage).
 * Never fabricates labels or runs any detector.
 */

import type {
  DriverMappingEntry,
  MarkerOverlayItem,
  SlotReadinessState,
  VisualizationSourcesInventory,
} from "./contracts";
import type { WorkspacePaneModel } from "./experiment-serializer";
import type { DeclaredSlotRef, PaneClockPlan } from "./pane-clock-policy";

export interface CaptureMarkerLoadState {
  readonly status: "loading" | "loaded" | "error";
  readonly items: readonly MarkerOverlayItem[];
  readonly errorMessage?: string;
}

export interface SlotLiveTelemetry {
  readonly timestampSec?: number;
  readonly slotState?: SlotReadinessState;
}

export interface PaneTraceabilityArgs {
  readonly pane: WorkspacePaneModel;
  readonly slots: readonly DeclaredSlotRef[];
  readonly plan: PaneClockPlan;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly markerStatesByCapture?: Readonly<
    Record<string, CaptureMarkerLoadState | undefined>
  >;
  readonly markersByCapture?: Readonly<
    Record<string, readonly MarkerOverlayItem[]>
  >;
  readonly slotTelemetry?: Readonly<
    Record<string, SlotLiveTelemetry | undefined>
  >;
  readonly slotTimestampsSec?: Readonly<Record<string, number | undefined>>;
}

export interface InputTraceDetail {
  readonly id: string;
  readonly heading: string;
  readonly lines: readonly string[];
}

function formatWindowSpan(
  start: number | null | undefined,
  end: number | null | undefined,
): string {
  if (
    (start === null || start === undefined) &&
    (end === null || end === undefined)
  ) {
    return "full";
  }
  const s = (start ?? 0).toFixed(1);
  const e = end === null || end === undefined ? "end" : end.toFixed(1);
  return `[${s}–${e} s]`;
}

function resolveMarkerState(
  captureId: string,
  args: PaneTraceabilityArgs,
): CaptureMarkerLoadState {
  const explicit = args.markerStatesByCapture?.[captureId];
  if (explicit) return explicit;
  const legacy = args.markersByCapture?.[captureId];
  return { status: "loaded", items: legacy ?? [] };
}

function formatMarkerEntries(
  captureId: string,
  state: CaptureMarkerLoadState,
  inventory: VisualizationSourcesInventory | null,
): readonly string[] {
  const items: string[] = [];
  const cap = inventory?.captures.find((c) => c.capture_id === captureId);
  for (const rng of cap?.marker_ranges ?? []) {
    const span = `${rng.start_seconds.toFixed(1)}–${rng.end_seconds === null ? "open" : rng.end_seconds.toFixed(1)}s`;
    items.push(`${rng.label} [${span}]`);
  }
  for (const mk of state.items) {
    const tagStr = mk.tags.length > 0 ? ` [${mk.tags.join(",")}]` : "";
    items.push(`${mk.label} @ ${mk.originalAtSeconds.toFixed(1)}s${tagStr}`);
  }
  return items;
}

function summarizeCaptureMarkers(
  captureId: string,
  state: CaptureMarkerLoadState,
  inventory: VisualizationSourcesInventory | null,
): string {
  if (state.status === "loading") return "loading...";
  if (state.status === "error") {
    return `metadata load failed (${state.errorMessage ?? "unavailable"})`;
  }
  const parts = formatMarkerEntries(captureId, state, inventory);
  if (parts.length === 0) return "none recorded";
  const preview = parts.slice(0, 4).join(", ");
  return parts.length > 4
    ? `${preview} (+${String(parts.length - 4)} more; see Full input details)`
    : preview;
}

function formatSlotTimestampPart(
  kind: "live" | "capture" | "derived",
  originSec: number,
  telemetry: SlotLiveTelemetry | undefined,
  inventory: VisualizationSourcesInventory | null,
): string {
  if (kind === "live") {
    return `live (${inventory?.live?.run_id ?? "inactive"})`;
  }
  const originStr = originSec.toFixed(1);
  const currentPart =
    telemetry?.timestampSec === undefined
      ? "awaiting frames"
      : `${telemetry.timestampSec.toFixed(1)}s`;
  const statePart =
    telemetry?.slotState && telemetry.slotState !== "ready"
      ? ` (${telemetry.slotState})`
      : "";
  return `origin ${originStr}s · current ${currentPart}${statePart}`;
}

function getTelemetry(
  slotId: string,
  args: PaneTraceabilityArgs,
): SlotLiveTelemetry | undefined {
  const explicit = args.slotTelemetry?.[slotId];
  if (explicit) return explicit;
  const legacyTs = args.slotTimestampsSec?.[slotId];
  return legacyTs === undefined ? undefined : { timestampSec: legacyTs };
}

function buildSlotTraceEntries(
  args: PaneTraceabilityArgs,
): DriverMappingEntry[] {
  const { slots, plan, inventory } = args;
  const entries: DriverMappingEntry[] = [];
  for (const slot of slots) {
    const info = plan.lineageBySlot[slot.slotId] as
      (typeof plan.lineageBySlot)[string] | undefined;
    if (!info) continue;
    const win = formatWindowSpan(info.selectedStartSec, info.selectedEndSec);
    const tsPart = formatSlotTimestampPart(
      info.kind,
      info.selectedStartSec ?? 0,
      getTelemetry(slot.slotId, args),
      inventory,
    );
    entries.push({
      id: `trace-slot-${slot.slotId}`,
      line: `${slot.label} → ${info.sourceValue} · ${info.channelModeId} · window ${win} · ${tsPart}`,
      severity: "normal",
      compatibilityClass: "DIRECT",
      activeLayer: "telemetry",
    });
    if (info.kind === "derived" && info.lineageSteps.length > 0) {
      entries.push({
        id: `trace-lineage-${slot.slotId}`,
        line: `${slot.label} lineage → ${info.lineageSteps.join(" ← ")}`,
        severity: info.timingUnmappable ? "caveat" : "normal",
        compatibilityClass: "MECHANICAL",
        activeLayer: "telemetry",
      });
    }
  }
  return entries;
}

export function buildPaneTraceabilityEntries(
  args: PaneTraceabilityArgs,
): readonly DriverMappingEntry[] {
  const { pane, plan, inventory } = args;
  const entries = buildSlotTraceEntries(args);

  for (const sync of Object.values(plan.sameCaptureSync)) {
    entries.push({
      id: `trace-sync-${sync.captureId}`,
      line: `Same-capture sync (${sync.captureId}) → shared cursor over ${formatWindowSpan(sync.commonStartSec, sync.commonEndSec)}`,
      severity: "normal",
      compatibilityClass: "DIRECT",
      activeLayer: "telemetry",
    });
  }

  for (const cid of plan.uniqueCaptureIds) {
    const state = resolveMarkerState(cid, args);
    const summary = summarizeCaptureMarkers(cid, state, inventory);
    entries.push({
      id: `trace-markers-${cid}`,
      line: `Capture ${cid} markers → ${summary}`,
      severity: state.status === "error" ? "caveat" : "normal",
      compatibilityClass: "DIRECT",
      activeLayer: "telemetry",
    });
  }

  if (plan.uniqueCaptureIds.length > 0) {
    const isOriginalRate = Math.abs(pane.speed - 1) < 1e-6;
    const rateDesc = isOriginalRate
      ? "1.0x original (uniform across all inputs; render maxFps separate)"
      : `${String(pane.speed)}x uniform across all inputs (non-original rate; render maxFps separate)`;
    entries.push({
      id: "trace-rate",
      line: `Playback rate → ${rateDesc}`,
      severity: isOriginalRate ? "normal" : "caveat",
      compatibilityClass: "MECHANICAL",
      activeLayer: "mapping",
    });
  }

  if (plan.isCrossRecording) {
    entries.push({
      id: "trace-cross-recording",
      line: `Cross-recording exploratory mix (${plan.uniqueCaptureIds.join(" + ")}) — independent origins, not shared_clock (no physiological alignment claim)`,
      severity: "caveat",
      compatibilityClass: "NO_DIRECT_EQUIVALENT",
      activeLayer: "telemetry",
    });
  }

  return entries;
}

function buildSlotDetailSection(
  slot: { slotId: string; label: string },
  args: PaneTraceabilityArgs,
): InputTraceDetail | null {
  const { plan, inventory } = args;
  const info = plan.lineageBySlot[slot.slotId] as
    (typeof plan.lineageBySlot)[string] | undefined;
  if (!info) return null;
  const eff = plan.effectiveBySlot[slot.slotId] as
    (typeof plan.effectiveBySlot)[string] | undefined;
  const tel = getTelemetry(slot.slotId, args);
  const lines = [
    `Source: ${info.sourceValue} · Projection: ${info.channelModeId}`,
    `Selected window: ${formatWindowSpan(info.selectedStartSec, info.selectedEndSec)} · Effective window: ${formatWindowSpan(eff?.startSeconds, eff?.endSeconds)}`,
    `Timing: ${formatSlotTimestampPart(info.kind, info.selectedStartSec ?? 0, tel, inventory)}`,
  ];
  if (info.kind === "derived") {
    lines.push(
      info.timingUnmappable
        ? "Upstream lineage: unmappable timing (no upstream capture metadata)"
        : `Upstream lineage: ${info.lineageSteps.join(" ← ")}`,
    );
    for (const cid of info.originatingCaptureIds) {
      const capClk = plan.captureClocks[cid] as
        (typeof plan.captureClocks)[string] | undefined;
      if (capClk) {
        lines.push(
          `Capture clock ${cid}: ${formatWindowSpan(capClk.startSeconds ?? null, capClk.endSeconds ?? null)}`,
        );
      }
    }
  }
  return {
    id: `detail-slot-${slot.slotId}`,
    heading: slot.label,
    lines,
  };
}

function buildCaptureDetailSection(
  cid: string,
  args: PaneTraceabilityArgs,
): InputTraceDetail {
  const state = resolveMarkerState(cid, args);
  const lines: string[] = [];
  if (state.status === "loading") {
    lines.push("Markers: loading...");
  } else if (state.status === "error") {
    lines.push(
      `Markers: metadata load failed (${state.errorMessage ?? "unavailable"})`,
    );
  } else {
    const all = formatMarkerEntries(cid, state, args.inventory);
    lines.push(...(all.length > 0 ? all : ["No markers or tags recorded"]));
  }
  return {
    id: `detail-cap-${cid}`,
    heading: `Capture ${cid} metadata & markers`,
    lines,
  };
}

/** Complete untruncated per-input & per-capture details reachable from ⓘ (C16-D). */
export function buildPaneTraceabilityDetails(
  args: PaneTraceabilityArgs,
): readonly InputTraceDetail[] {
  const details: InputTraceDetail[] = [];
  for (const slot of args.slots) {
    const section = buildSlotDetailSection(slot, args);
    if (section) details.push(section);
  }
  for (const cid of args.plan.uniqueCaptureIds) {
    details.push(buildCaptureDetailSection(cid, args));
  }
  return details;
}
