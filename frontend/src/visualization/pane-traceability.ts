/**
 * Per-input traceability & metadata disclosure builder for the ⓘ popover (UD-02, C15-C).
 *
 * Exposes each declared slot's session/recording, channel/projection, selected window,
 * original/current timestamps, derived upstream lineage, attached persisted markers/tags,
 * uniform playback rate, same-capture overlap window, and cross-recording caveats.
 * Never fabricates labels or runs any detector.
 */

import type {
  DriverMappingEntry,
  MarkerOverlayItem,
  VisualizationSourcesInventory,
} from "./contracts";
import type { WorkspacePaneModel } from "./experiment-serializer";
import type { DeclaredSlotRef, PaneClockPlan } from "./pane-clock-policy";

export interface PaneTraceabilityArgs {
  readonly pane: WorkspacePaneModel;
  readonly slots: readonly DeclaredSlotRef[];
  readonly plan: PaneClockPlan;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly markersByCapture: Readonly<
    Record<string, readonly MarkerOverlayItem[]>
  >;
  readonly slotTimestampsSec: Readonly<Record<string, number | undefined>>;
}

function formatWindowSpan(start: number | null, end: number | null): string {
  if (start === null && end === null) return "full";
  const s = (start ?? 0).toFixed(1);
  const e = end === null ? "end" : end.toFixed(1);
  return `[${s}–${e} s]`;
}

function summarizeCaptureMarkers(
  captureId: string,
  markers: readonly MarkerOverlayItem[] | undefined,
  inventory: VisualizationSourcesInventory | null,
): string {
  const parts: string[] = [];
  const cap = inventory?.captures.find((c) => c.capture_id === captureId);
  for (const rng of cap?.marker_ranges ?? []) {
    const span = `${rng.start_seconds.toFixed(1)}–${rng.end_seconds === null ? "open" : rng.end_seconds.toFixed(1)}s`;
    parts.push(`${rng.label} [${span}]`);
  }
  for (const mk of markers ?? []) {
    const tagStr = mk.tags.length > 0 ? ` [${mk.tags.join(",")}]` : "";
    parts.push(`${mk.label} @ ${mk.originalAtSeconds.toFixed(1)}s${tagStr}`);
  }
  if (parts.length === 0) return "none recorded";
  const preview = parts.slice(0, 4).join(", ");
  return parts.length > 4
    ? `${preview} (+${String(parts.length - 4)} more)`
    : preview;
}

function formatSlotTimestampPart(
  kind: "live" | "capture" | "derived",
  originSec: number,
  currentSec: number | undefined,
  inventory: VisualizationSourcesInventory | null,
): string {
  if (kind === "live") {
    return `live (${inventory?.live?.run_id ?? "inactive"})`;
  }
  const originStr = originSec.toFixed(1);
  const currentStr =
    currentSec === undefined ? originStr : currentSec.toFixed(1);
  return `origin ${originStr}s · current ${currentStr}s`;
}

function buildSlotTraceEntries(
  args: PaneTraceabilityArgs,
): DriverMappingEntry[] {
  const { slots, plan, inventory, slotTimestampsSec } = args;
  const entries: DriverMappingEntry[] = [];
  for (const slot of slots) {
    const info = plan.lineageBySlot[slot.slotId] as
      (typeof plan.lineageBySlot)[string] | undefined;
    if (!info) continue;
    const win = formatWindowSpan(info.selectedStartSec, info.selectedEndSec);
    const tsPart = formatSlotTimestampPart(
      info.kind,
      info.selectedStartSec ?? 0,
      slotTimestampsSec[slot.slotId],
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
        severity: "normal",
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
  const { pane, plan, inventory, markersByCapture } = args;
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
    const summary = summarizeCaptureMarkers(
      cid,
      markersByCapture[cid],
      inventory,
    );
    entries.push({
      id: `trace-markers-${cid}`,
      line: `Capture ${cid} markers → ${summary}`,
      severity: "normal",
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
