/**
 * General N-slot per-pane clock, capture-overlap, and uniform-rate policy (UD-02, C15-A–C15-C, C16-A).
 *
 * Separates:
 * 1. Logical selection identity (per-slot sourceValue, logicalSourceId, selected window, channel),
 * 2. Capture-clock identity (keyed by originating captureId across EVERY contributing upstream
 *    branch within ONE pane; independent across panes),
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

export interface UpstreamBranchConstraint {
  readonly captureId: string | null;
  readonly streamKey: string | null;
  readonly startSec: number | null;
  readonly endSec: number | null;
  readonly speed: number | null;
  readonly loop: boolean | null;
  readonly offsetSec: number;
}

export interface SlotLineageInfo {
  readonly slotId: string;
  readonly label: string;
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly kind: "live" | "capture" | "derived";
  readonly originatingCaptureIds: readonly string[];
  readonly branches: readonly UpstreamBranchConstraint[];
  readonly lineageSteps: readonly string[];
  readonly selectedStartSec: number | null;
  readonly selectedEndSec: number | null;
  readonly speed: number;
  readonly loop: boolean;
  readonly groupId: string | null;
  readonly memberOffsetSec: number;
  readonly logicalSourceId: string | null;
  readonly hasExplicitSecondary: boolean;
  readonly timingUnmappable: boolean;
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

interface DerivedWalk {
  readonly captureIds: string[];
  readonly steps: string[];
  readonly branches: UpstreamBranchConstraint[];
}

const EMPTY_WALK: DerivedWalk = { captureIds: [], steps: [], branches: [] };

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

function mergeDerivedWalk(base: DerivedWalk, up: DerivedWalk): DerivedWalk {
  const captureIds = [...base.captureIds];
  for (const cid of up.captureIds) {
    if (!captureIds.includes(cid)) captureIds.push(cid);
  }
  return {
    captureIds,
    steps: [...base.steps, ...up.steps],
    branches: [...base.branches, ...up.branches],
  };
}

function leafWalkFromOutput(out: ActiveOutputInventory): DerivedWalk {
  const branch: UpstreamBranchConstraint = {
    captureId: out.capture_id,
    streamKey: out.stream_output_key,
    startSec: out.start_seconds ?? null,
    endSec: out.end_seconds ?? null,
    speed: out.speed ?? null,
    loop: out.loop ?? null,
    offsetSec: out.member_offset_sec ?? 0,
  };
  return {
    captureIds: out.capture_id ? [out.capture_id] : [],
    steps: [out.capture_id ? `capture:${out.capture_id}` : out.label],
    branches: [branch],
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
  let acc: DerivedWalk = { captureIds: [], steps: [txStep], branches: [] };
  for (const binding of Object.values(out.input_bindings ?? {})) {
    acc = mergeDerivedWalk(
      acc,
      walkInventoryDerived(binding.stream_output_key, inventory, visited),
    );
  }
  if (acc.branches.length === 0 && out.capture_id) {
    return {
      captureIds: [out.capture_id],
      steps: acc.steps,
      branches: [leafWalkFromOutput(out).branches[0]],
    };
  }
  return acc;
}

function walkGraphSnapshot(graph: LogicalTransformGraphSnapshot): DerivedWalk {
  const captureIds: string[] = [];
  const steps: string[] = [];
  const branches: UpstreamBranchConstraint[] = [];
  const offsetBySrc = new Map<string, number>();
  for (const grp of graph.logicalPlaybackGroups ?? []) {
    for (const m of grp.members) {
      offsetBySrc.set(m.logicalSourceId, m.memberOffsetSec);
    }
  }
  for (const tx of graph.logicalTransforms) {
    steps.push(`${tx.transformId}${formatParamsBrief(tx.params)}`);
  }
  for (const src of graph.logicalSources) {
    if (src.kind === "capture" && src.captureId) {
      if (!captureIds.includes(src.captureId)) captureIds.push(src.captureId);
      steps.push(`capture:${src.captureId}`);
      branches.push({
        captureId: src.captureId,
        streamKey: null,
        startSec: src.startSeconds ?? null,
        endSec: src.endSeconds ?? null,
        speed: src.speed ?? null,
        loop: src.loop ?? null,
        offsetSec: offsetBySrc.get(src.logicalId) ?? 0,
      });
    }
  }
  return { captureIds, steps, branches };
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

function buildDerivedSlotLineage(
  slot: DeclaredSlotRef,
  raw: RawSlotInputs,
  inventory: VisualizationSourcesInventory | null,
): SlotLineageInfo {
  const [streamKey] = raw.sourceValue.slice("derived:".length).split("|");
  const inv = walkInventoryDerived(streamKey, inventory);
  const resolved =
    inv.branches.length > 0 || !raw.graph ? inv : walkGraphSnapshot(raw.graph);
  const first = resolved.branches.at(0);
  return {
    slotId: slot.slotId,
    label: slot.label,
    sourceValue: raw.sourceValue,
    channelModeId: raw.channelModeId,
    kind: "derived",
    originatingCaptureIds: resolved.captureIds,
    branches: resolved.branches,
    lineageSteps: resolved.steps,
    selectedStartSec: raw.rawStart ?? first?.startSec ?? null,
    selectedEndSec: raw.rawEnd ?? first?.endSec ?? null,
    speed: first?.speed ?? raw.speed,
    loop: raw.loop,
    groupId: raw.groupId,
    memberOffsetSec: first?.offsetSec ?? raw.memberOffsetSec,
    logicalSourceId: raw.logicalSourceId,
    hasExplicitSecondary: raw.hasExplicitSecondary,
    timingUnmappable: resolved.branches.length === 0,
  };
}

function buildSlotLineage(
  pane: WorkspacePaneModel,
  slot: DeclaredSlotRef,
  isPrimary: boolean,
  inventory: VisualizationSourcesInventory | null,
): SlotLineageInfo {
  const raw = extractRawSlotInputs(pane, slot.slotId, isPrimary);
  if (raw.sourceValue.startsWith("derived:")) {
    return buildDerivedSlotLineage(slot, raw, inventory);
  }
  const capId = raw.sourceValue.startsWith("capture:")
    ? raw.sourceValue.slice("capture:".length)
    : null;
  const branches: UpstreamBranchConstraint[] = capId
    ? [
        {
          captureId: capId,
          streamKey: null,
          startSec: raw.rawStart,
          endSec: raw.rawEnd,
          speed: raw.speed,
          loop: raw.loop,
          offsetSec: raw.memberOffsetSec,
        },
      ]
    : [];
  return {
    slotId: slot.slotId,
    label: slot.label,
    sourceValue: raw.sourceValue,
    channelModeId: raw.channelModeId,
    kind: capId ? "capture" : "live",
    originatingCaptureIds: capId ? [capId] : [],
    branches,
    lineageSteps: [capId ? `capture:${capId}` : "live"],
    selectedStartSec: capId ? raw.rawStart : null,
    selectedEndSec: capId ? raw.rawEnd : null,
    speed: raw.speed,
    loop: raw.loop,
    groupId: capId ? raw.groupId : null,
    memberOffsetSec: capId ? raw.memberOffsetSec : 0,
    logicalSourceId: capId ? raw.logicalSourceId : null,
    hasExplicitSecondary: raw.hasExplicitSecondary,
    timingUnmappable: false,
  };
}

interface CaptureConstraintRef {
  readonly slotId: string;
  readonly label: string;
  readonly startSec: number | null;
  readonly endSec: number | null;
  readonly speed: number;
  readonly offsetSec: number;
}

function collectCaptureConstraints(
  infos: readonly SlotLineageInfo[],
): Map<string, CaptureConstraintRef[]> {
  const byCapture = new Map<string, CaptureConstraintRef[]>();
  for (const info of infos) {
    for (const br of info.branches) {
      if (!br.captureId) continue;
      const list = byCapture.get(br.captureId) ?? [];
      list.push({
        slotId: info.slotId,
        label: info.label,
        startSec: br.startSec,
        endSec: br.endSec,
        speed: br.speed ?? info.speed,
        offsetSec: br.offsetSec,
      });
      byCapture.set(br.captureId, list);
    }
  }
  return byCapture;
}

function checkUniformRate(
  byCapture: ReadonlyMap<string, readonly CaptureConstraintRef[]>,
): IncompatibleInputError | null {
  const allRefs: CaptureConstraintRef[] = [];
  for (const list of byCapture.values()) allRefs.push(...list);
  if (allRefs.length < 2) return null;
  const first = allRefs[0];
  const mismatch = allRefs.find(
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
  members: readonly CaptureConstraintRef[],
  inventory: VisualizationSourcesInventory | null,
):
  | { readonly ok: true; readonly sync: SameCaptureSyncWindow }
  | { readonly ok: false; readonly error: IncompatibleInputError } {
  const first = members[0];
  const offsetConflict = members.find(
    (m) => Math.abs(m.offsetSec - first.offsetSec) > 1e-6,
  );
  if (offsetConflict) {
    return {
      ok: false,
      error: {
        code: "incompatible_same_capture_offset",
        slotId: offsetConflict.slotId,
        expected: `offset ${first.offsetSec.toFixed(1)} s`,
        actual: `offset ${offsetConflict.offsetSec.toFixed(1)} s`,
        message: `Inputs from capture ${capId} share one capture-time cursor and cannot use conflicting offsets (${first.label}: ${first.offsetSec.toFixed(1)} s vs ${offsetConflict.label}: ${offsetConflict.offsetSec.toFixed(1)} s).`,
      },
    };
  }
  const dur = captureDurationOf(capId, inventory);
  let commonStart = 0;
  let commonEnd: number | null = null;
  for (const m of members) {
    const s = m.startSec ?? 0;
    const e = m.endSec ?? dur;
    if (s > commonStart) commonStart = s;
    if (e !== null) {
      commonEnd = commonEnd === null ? e : Math.min(commonEnd, e);
    }
  }
  if (commonEnd !== null && commonEnd <= commonStart) {
    const desc = members
      .map((m) => `${m.label} ${formatWin(m.startSec ?? 0, m.endSec)}`)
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
      slotIds: [...new Set(members.map((m) => m.slotId))],
    },
  };
}

function resolveSameCaptureSyncs(
  byCapture: ReadonlyMap<string, readonly CaptureConstraintRef[]>,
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
 * declared user input slots (`N >= 1`) and all contributing upstream branches.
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
  for (const info of infos) lineageBySlot[info.slotId] = info;

  const byCapture = collectCaptureConstraints(infos);
  const uniqueCaptureIds = [...byCapture.keys()];
  const rateError = checkUniformRate(byCapture);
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
