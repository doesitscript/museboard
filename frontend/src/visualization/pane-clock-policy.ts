/**
 * General N-slot per-pane clock, capture-overlap, and uniform-rate policy (UD-02, C15-A–C15-C).
 *
 * Separates:
 * 1. Logical selection identity (per-slot sourceValue, logicalSourceId, selected window, channel),
 * 2. Capture-clock identity (keyed by originating captureId within ONE pane; independent across panes),
 * 3. Physical lease/reader sharing (handled downstream in pane-sync.ts).
 */

import type {
  ActiveOutputInventory,
  IncompatibleInputError,
  VisualizationSourcesInventory,
} from "./contracts";
import type {
  LogicalTransformGraphSnapshot,
  PaneSlotSelection,
  WorkspacePaneModel,
} from "./experiment-serializer";

export interface DeclaredSlotRef {
  readonly slotId: string;
  readonly label: string;
}

export interface SlotLineageInfo {
  readonly slotId: string;
  readonly label: string;
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly kind: "live" | "capture" | "derived";
  readonly originatingCaptureIds: readonly string[];
  readonly lineageSteps: readonly string[];
  readonly selectedStartSec: number | null;
  readonly selectedEndSec: number | null;
  readonly speed: number;
  readonly loop: boolean;
  readonly groupId: string | null;
  readonly memberOffsetSec: number;
  readonly logicalSourceId: string | null;
  readonly hasExplicitSecondary: boolean;
}

export interface EffectiveSlotWindow {
  readonly startSeconds: number | undefined;
  readonly endSeconds: number | null | undefined;
  readonly speed: number;
  readonly loop: boolean;
  readonly groupId: string | null;
  readonly memberOffsetSec: number | undefined;
}

export interface SameCaptureSyncWindow {
  readonly captureId: string;
  readonly commonStartSec: number;
  readonly commonEndSec: number | null;
  readonly slotIds: readonly string[];
}

export interface PaneClockPlan {
  readonly compatible: boolean;
  readonly error: IncompatibleInputError | null;
  readonly uniformSpeed: number;
  readonly uniqueCaptureIds: readonly string[];
  readonly isCrossRecording: boolean;
  readonly lineageBySlot: Readonly<Record<string, SlotLineageInfo>>;
  readonly effectiveBySlot: Readonly<Record<string, EffectiveSlotWindow>>;
  readonly sameCaptureSync: Readonly<Record<string, SameCaptureSyncWindow>>;
}

function captureDurationOf(
  captureId: string,
  inventory: VisualizationSourcesInventory | null,
): number | null {
  const cap = inventory?.captures.find((c) => c.capture_id === captureId);
  return cap ? cap.elapsed_seconds : null;
}

function formatParamsBrief(params: Readonly<Record<string, unknown>>): string {
  const pairs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${String(v)}`);
  return pairs.length > 0 ? `(${pairs.join(", ")})` : "";
}

interface DerivedWalk {
  readonly captureIds: string[];
  readonly steps: string[];
  readonly startSec: number | null;
  readonly endSec: number | null;
  readonly speed: number | null;
  readonly offsetSec: number | null;
}

const EMPTY_WALK: DerivedWalk = {
  captureIds: [],
  steps: [],
  startSec: null,
  endSec: null,
  speed: null,
  offsetSec: null,
};

function mergeDerivedWalk(base: DerivedWalk, up: DerivedWalk): DerivedWalk {
  const captureIds = [...base.captureIds];
  for (const cid of up.captureIds) {
    if (!captureIds.includes(cid)) captureIds.push(cid);
  }
  return {
    captureIds,
    steps: [...base.steps, ...up.steps],
    startSec: base.startSec ?? up.startSec,
    endSec: base.endSec ?? up.endSec,
    speed: base.speed ?? up.speed,
    offsetSec: base.offsetSec ?? up.offsetSec,
  };
}

function leafWalkFromOutput(out: ActiveOutputInventory): DerivedWalk {
  return {
    captureIds: out.capture_id ? [out.capture_id] : [],
    steps: [out.capture_id ? `capture:${out.capture_id}` : out.label],
    startSec: out.start_seconds ?? null,
    endSec: out.end_seconds ?? null,
    speed: out.speed ?? null,
    offsetSec: out.member_offset_sec ?? null,
  };
}

function walkInventoryDerived(
  streamKey: string,
  inventory: VisualizationSourcesInventory | null,
  visited = new Set<string>(),
): DerivedWalk {
  if (visited.has(streamKey)) return EMPTY_WALK;
  visited.add(streamKey);
  const out = inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
  if (!out) return { ...EMPTY_WALK, steps: [streamKey] };
  if (out.resource_kind !== "transform") return leafWalkFromOutput(out);
  const txStep = `${out.transform_id ?? "transform"}${formatParamsBrief(out.transform_params ?? {})}`;
  let acc: DerivedWalk = {
    ...leafWalkFromOutput(out),
    captureIds: [],
    steps: [txStep],
  };
  for (const binding of Object.values(out.input_bindings ?? {})) {
    acc = mergeDerivedWalk(
      acc,
      walkInventoryDerived(binding.stream_output_key, inventory, visited),
    );
  }
  return acc.captureIds.length === 0 && out.capture_id
    ? { ...acc, captureIds: [out.capture_id] }
    : acc;
}

function walkGraphSnapshot(graph: LogicalTransformGraphSnapshot): {
  readonly captureIds: string[];
  readonly steps: string[];
  readonly startSec: number | null;
  readonly endSec: number | null;
  readonly speed: number | null;
} {
  const captureIds: string[] = [];
  const steps: string[] = [];
  let startSec: number | null = null;
  let endSec: number | null = null;
  let speed: number | null = null;
  for (const tx of graph.logicalTransforms) {
    steps.push(`${tx.transformId}${formatParamsBrief(tx.params)}`);
  }
  for (const src of graph.logicalSources) {
    if (src.kind === "capture" && src.captureId) {
      if (!captureIds.includes(src.captureId)) captureIds.push(src.captureId);
      steps.push(`capture:${src.captureId}`);
      startSec ??= src.startSeconds ?? null;
      endSec ??= src.endSeconds ?? null;
      speed ??= src.speed ?? null;
    }
  }
  return { captureIds, steps, startSec, endSec, speed };
}

function defaultSecondarySelection(
  pane: WorkspacePaneModel,
  slotId: string,
): PaneSlotSelection {
  return (
    pane.secondarySlots?.[slotId] ?? {
      sourceValue: pane.sourceValue,
      channelModeId:
        slotId === "right" && pane.channelModeId === "ALL"
          ? "AF8"
          : pane.channelModeId,
    }
  );
}

interface RawSlotInputs {
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly speed: number;
  readonly loop: boolean;
  readonly groupId: string | null;
  readonly memberOffsetSec: number;
  readonly logicalSourceId: string | null;
  readonly rawStart: number | null;
  readonly rawEnd: number | null;
  readonly graph: LogicalTransformGraphSnapshot | null;
  readonly hasExplicitSecondary: boolean;
}

function extractPrimaryInputs(pane: WorkspacePaneModel): RawSlotInputs {
  return {
    sourceValue: pane.sourceValue,
    channelModeId: pane.channelModeId,
    speed: pane.speed,
    loop: pane.loop,
    groupId: pane.groupId,
    memberOffsetSec: pane.memberOffsetSec ?? 0,
    logicalSourceId: pane.primaryLogicalSourceId ?? null,
    rawStart: pane.startSeconds ?? null,
    rawEnd: pane.endSeconds ?? null,
    graph: pane.logicalTransformGraph ?? null,
    hasExplicitSecondary: false,
  };
}

function extractRawSlotInputs(
  pane: WorkspacePaneModel,
  slotId: string,
  isPrimary: boolean,
): RawSlotInputs {
  if (isPrimary) return extractPrimaryInputs(pane);
  const sel = defaultSecondarySelection(pane, slotId);
  return {
    sourceValue: sel.sourceValue,
    channelModeId: sel.channelModeId,
    speed: sel.speed ?? pane.speed,
    loop: sel.loop ?? pane.loop,
    groupId: sel.groupId ?? null,
    memberOffsetSec: sel.memberOffsetSec ?? 0,
    logicalSourceId: sel.logicalSourceId ?? null,
    rawStart: sel.startSeconds ?? null,
    rawEnd: sel.endSeconds ?? null,
    graph: sel.logicalTransformGraph ?? null,
    hasExplicitSecondary: pane.secondarySlots?.[slotId] !== undefined,
  };
}

function pickDerivedSource(
  streamKey: string,
  raw: RawSlotInputs,
  inventory: VisualizationSourcesInventory | null,
) {
  const inv = walkInventoryDerived(streamKey, inventory);
  if (inv.captureIds.length > 0 || !raw.graph) return inv;
  const snap = walkGraphSnapshot(raw.graph);
  return { ...snap, offsetSec: null };
}

function buildDerivedSlotLineage(
  slot: DeclaredSlotRef,
  raw: RawSlotInputs,
  inventory: VisualizationSourcesInventory | null,
): SlotLineageInfo {
  const [streamKey] = raw.sourceValue.slice("derived:".length).split("|");
  const resolved = pickDerivedSource(streamKey, raw, inventory);
  return {
    slotId: slot.slotId,
    label: slot.label,
    sourceValue: raw.sourceValue,
    channelModeId: raw.channelModeId,
    kind: "derived",
    originatingCaptureIds: resolved.captureIds,
    lineageSteps: resolved.steps,
    selectedStartSec: raw.rawStart ?? resolved.startSec,
    selectedEndSec: raw.rawEnd ?? resolved.endSec,
    speed: resolved.speed ?? raw.speed,
    loop: raw.loop,
    groupId: raw.groupId,
    memberOffsetSec: resolved.offsetSec ?? raw.memberOffsetSec,
    logicalSourceId: raw.logicalSourceId,
    hasExplicitSecondary: raw.hasExplicitSecondary,
  };
}

function buildSlotLineage(
  pane: WorkspacePaneModel,
  slot: DeclaredSlotRef,
  isPrimary: boolean,
  inventory: VisualizationSourcesInventory | null,
): SlotLineageInfo {
  const raw = extractRawSlotInputs(pane, slot.slotId, isPrimary);
  if (raw.sourceValue.startsWith("capture:")) {
    const capId = raw.sourceValue.slice("capture:".length);
    return {
      slotId: slot.slotId,
      label: slot.label,
      sourceValue: raw.sourceValue,
      channelModeId: raw.channelModeId,
      kind: "capture",
      originatingCaptureIds: [capId],
      lineageSteps: [`capture:${capId}`],
      selectedStartSec: raw.rawStart,
      selectedEndSec: raw.rawEnd,
      speed: raw.speed,
      loop: raw.loop,
      groupId: raw.groupId,
      memberOffsetSec: raw.memberOffsetSec,
      logicalSourceId: raw.logicalSourceId,
      hasExplicitSecondary: raw.hasExplicitSecondary,
    };
  }
  if (raw.sourceValue.startsWith("derived:")) {
    return buildDerivedSlotLineage(slot, raw, inventory);
  }
  return {
    slotId: slot.slotId,
    label: slot.label,
    sourceValue: raw.sourceValue,
    channelModeId: raw.channelModeId,
    kind: "live",
    originatingCaptureIds: [],
    lineageSteps: ["live"],
    selectedStartSec: null,
    selectedEndSec: null,
    speed: raw.speed,
    loop: raw.loop,
    groupId: null,
    memberOffsetSec: 0,
    logicalSourceId: null,
    hasExplicitSecondary: raw.hasExplicitSecondary,
  };
}

function checkUniformRate(
  infos: readonly SlotLineageInfo[],
): IncompatibleInputError | null {
  const captureBacked = infos.filter((i) => i.originatingCaptureIds.length > 0);
  if (captureBacked.length < 2) return null;
  const first = captureBacked[0];
  const mismatch = captureBacked.find(
    (item) => Math.abs(item.speed - first.speed) > 1e-6,
  );
  if (!mismatch) return null;
  return {
    code: "incompatible_playback_rate",
    slotId: mismatch.slotId,
    expected: `${String(first.speed)}x uniform`,
    actual: `${String(mismatch.speed)}x`,
    message: `All inputs in a pane must share one playback rate: ${first.label} (${String(first.speed)}x) conflicts with ${mismatch.label} (${String(mismatch.speed)}x). Align rates or clear the conflicting slot rate.`,
  };
}

function formatWin(start: number, end: number | null): string {
  return `[${start.toFixed(1)}–${end === null ? "end" : end.toFixed(1)} s]`;
}

function intersectSameCaptureSlots(
  capId: string,
  members: readonly SlotLineageInfo[],
  inventory: VisualizationSourcesInventory | null,
):
  | { readonly ok: true; readonly sync: SameCaptureSyncWindow }
  | { readonly ok: false; readonly error: IncompatibleInputError } {
  const first = members[0];
  const offsetConflict = members.find(
    (m) => Math.abs(m.memberOffsetSec - first.memberOffsetSec) > 1e-6,
  );
  if (offsetConflict) {
    return {
      ok: false,
      error: {
        code: "incompatible_same_capture_offset",
        slotId: offsetConflict.slotId,
        expected: `offset ${first.memberOffsetSec.toFixed(1)} s`,
        actual: `offset ${offsetConflict.memberOffsetSec.toFixed(1)} s`,
        message: `Inputs from capture ${capId} share one capture-time cursor and cannot use conflicting offsets (${first.label}: ${first.memberOffsetSec.toFixed(1)} s vs ${offsetConflict.label}: ${offsetConflict.memberOffsetSec.toFixed(1)} s).`,
      },
    };
  }
  const dur = captureDurationOf(capId, inventory);
  let commonStart = 0;
  let commonEnd: number | null = null;
  for (const m of members) {
    const s = m.selectedStartSec ?? 0;
    const e = m.selectedEndSec ?? dur;
    if (s > commonStart) commonStart = s;
    if (e !== null) {
      commonEnd = commonEnd === null ? e : Math.min(commonEnd, e);
    }
  }
  if (commonEnd !== null && commonEnd <= commonStart) {
    const desc = members
      .map(
        (m) =>
          `${m.label} ${formatWin(m.selectedStartSec ?? 0, m.selectedEndSec)}`,
      )
      .join(" and ");
    return {
      ok: false,
      error: {
        code: "incompatible_same_capture_windows",
        slotId: members[1].slotId,
        expected: `overlapping capture time on ${capId}`,
        actual: desc,
        message: `Inputs from capture ${capId} have no overlapping capture time (${desc}). Same-capture inputs share one capture-time cursor; choose overlapping windows or a different recording.`,
      },
    };
  }
  return {
    ok: true,
    sync: {
      captureId: capId,
      commonStartSec: commonStart,
      commonEndSec: commonEnd,
      slotIds: members.map((m) => m.slotId),
    },
  };
}

function resolveSameCaptureSyncs(
  byCapture: ReadonlyMap<string, readonly SlotLineageInfo[]>,
  inventory: VisualizationSourcesInventory | null,
): {
  readonly error: IncompatibleInputError | null;
  readonly sameCaptureSync: Record<string, SameCaptureSyncWindow>;
} {
  const sameCaptureSync: Record<string, SameCaptureSyncWindow> = {};
  for (const [cid, members] of byCapture.entries()) {
    if (members.length < 2) continue;
    const res = intersectSameCaptureSlots(cid, members, inventory);
    if (!res.ok) return { error: res.error, sameCaptureSync };
    sameCaptureSync[cid] = res.sync;
  }
  return { error: null, sameCaptureSync };
}

function buildEffectiveBySlot(
  infos: readonly SlotLineageInfo[],
  paneSpeed: number,
  sameCaptureSync: Readonly<Record<string, SameCaptureSyncWindow>>,
): Record<string, EffectiveSlotWindow> {
  const out: Record<string, EffectiveSlotWindow> = {};
  for (const info of infos) {
    const sync =
      info.originatingCaptureIds.length === 1
        ? sameCaptureSync[info.originatingCaptureIds[0]]
        : undefined;
    out[info.slotId] = {
      startSeconds: sync
        ? sync.commonStartSec
        : (info.selectedStartSec ?? undefined),
      endSeconds: sync ? sync.commonEndSec : (info.selectedEndSec ?? undefined),
      speed: paneSpeed,
      loop: info.loop,
      groupId: info.groupId,
      memberOffsetSec:
        info.memberOffsetSec !== 0 ? info.memberOffsetSec : undefined,
    };
  }
  return out;
}

/**
 * Evaluate UD-02 clock compatibility and effective runtime windows across all
 * declared user input slots (`N >= 1`) of a single pane.
 */
export function evaluatePaneClockPlan(
  pane: WorkspacePaneModel,
  slots: readonly DeclaredSlotRef[],
  inventory: VisualizationSourcesInventory | null,
): PaneClockPlan {
  const effectiveSlots =
    slots.length > 0 ? slots : [{ slotId: "signal", label: "Signal" }];
  const infos = effectiveSlots.map((slot, idx) =>
    buildSlotLineage(pane, slot, idx === 0, inventory),
  );
  const lineageBySlot: Record<string, SlotLineageInfo> = {};
  const byCapture = new Map<string, SlotLineageInfo[]>();
  const uniqueCaptureIds: string[] = [];

  for (const info of infos) {
    lineageBySlot[info.slotId] = info;
    for (const cid of info.originatingCaptureIds) {
      if (!uniqueCaptureIds.includes(cid)) uniqueCaptureIds.push(cid);
      const list = byCapture.get(cid) ?? [];
      list.push(info);
      byCapture.set(cid, list);
    }
  }

  const rateError = checkUniformRate(infos);
  const syncResult = rateError
    ? { error: rateError, sameCaptureSync: {} }
    : resolveSameCaptureSyncs(byCapture, inventory);

  return {
    compatible: syncResult.error === null,
    error: syncResult.error,
    uniformSpeed: pane.speed,
    uniqueCaptureIds,
    isCrossRecording: uniqueCaptureIds.length > 1,
    lineageBySlot,
    effectiveBySlot: buildEffectiveBySlot(
      infos,
      pane.speed,
      syncResult.sameCaptureSync,
    ),
    sameCaptureSync: syncResult.sameCaptureSync,
  };
}
