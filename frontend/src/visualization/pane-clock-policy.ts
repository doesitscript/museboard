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
  IncompatibleInputError,
  VisualizationSourcesInventory,
} from "./contracts";
import type { OwnedDerivedLease } from "./components/pane-derived-sync";
import type {
  LogicalTransformGraphSnapshot,
  PaneSlotSelection,
  WorkspacePaneModel,
} from "./experiment-serializer";

import {
  collectCaptureConstraints,
  walkGraphSnapshot,
  walkInventoryDerived,
  type CaptureConstraintRef,
  type DeclaredSlotRef,
  type EffectiveCaptureClock,
  type EffectiveSlotWindow,
  type OwnedWalkContext,
  type PaneClockPlan,
  type SameCaptureSyncWindow,
  type SlotLineageInfo,
  type UpstreamBranchConstraint,
} from "./pane-clock-types";

export type {
  DeclaredSlotRef,
  EffectiveCaptureClock,
  EffectiveSlotWindow,
  PaneClockPlan,
  SameCaptureSyncWindow,
  SlotLineageInfo,
  UpstreamBranchConstraint,
} from "./pane-clock-types";

function captureDurationOf(
  captureId: string,
  inventory: VisualizationSourcesInventory | null,
): number | null {
  const cap = inventory?.captures.find((c) => c.capture_id === captureId);
  return cap ? cap.elapsed_seconds : null;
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
  readonly rawMemberOffset: number | null;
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
    rawMemberOffset: pane.memberOffsetSec ?? null,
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
    rawMemberOffset: sel.memberOffsetSec ?? null,
    logicalSourceId: sel.logicalSourceId ?? null,
    rawStart: sel.startSeconds ?? null,
    rawEnd: sel.endSeconds ?? null,
    graph: sel.logicalTransformGraph ?? null,
    hasExplicitSecondary: pane.secondarySlots?.[slotId] !== undefined,
  };
}

function resolveDerivedWalk(
  raw: RawSlotInputs,
  inventory: VisualizationSourcesInventory | null,
  ownedCtx?: OwnedWalkContext,
) {
  const [streamKey] = raw.sourceValue.slice("derived:".length).split("|");
  const inv = walkInventoryDerived(streamKey, inventory, new Set(), ownedCtx);
  if ((!inv.hasUnknownBranch && inv.branches.length > 0) || !raw.graph) {
    return inv;
  }
  return walkGraphSnapshot(raw.graph);
}

function buildDerivedSlotLineage(
  slot: DeclaredSlotRef,
  raw: RawSlotInputs,
  inventory: VisualizationSourcesInventory | null,
  ownedCtx?: OwnedWalkContext,
): SlotLineageInfo {
  const resolved = resolveDerivedWalk(raw, inventory, ownedCtx);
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
    explicitStartSec: raw.rawStart,
    explicitEndSec: raw.rawEnd,
    explicitOffsetSec: raw.rawMemberOffset,
    speed: first?.speed ?? raw.speed,
    loop: raw.loop,
    groupId: raw.groupId,
    memberOffsetSec: raw.rawMemberOffset ?? first?.offsetSec ?? 0,
    logicalSourceId: raw.logicalSourceId,
    hasExplicitSecondary: raw.hasExplicitSecondary,
    timingUnmappable:
      resolved.branches.length === 0 || resolved.hasUnknownBranch,
  };
}

function buildSlotLineage(
  pane: WorkspacePaneModel,
  slot: DeclaredSlotRef,
  isPrimary: boolean,
  inventory: VisualizationSourcesInventory | null,
  ownedCtx?: OwnedWalkContext,
): SlotLineageInfo {
  const raw = extractRawSlotInputs(pane, slot.slotId, isPrimary);
  if (raw.sourceValue.startsWith("derived:")) {
    return buildDerivedSlotLineage(slot, raw, inventory, ownedCtx);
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

function checkUnmappableDerived(
  infos: readonly SlotLineageInfo[],
): IncompatibleInputError | null {
  const unmappable = infos.find(
    (info) =>
      info.kind === "derived" &&
      info.timingUnmappable &&
      (info.branches.length > 0 || infos.length > 1),
  );
  if (!unmappable) return null;
  return {
    code: "unmappable_upstream_timing",
    slotId: unmappable.slotId,
    expected: "complete upstream capture/timing metadata for every branch",
    actual: unmappable.lineageSteps.join(" ← ") || unmappable.sourceValue,
    message: `${unmappable.label} has missing or unmappable upstream timing metadata (${unmappable.lineageSteps.join(" ← ")}); synchronization and playback rate cannot be verified.`,
  };
}

function buildCaptureClocks(
  byCapture: ReadonlyMap<string, readonly CaptureConstraintRef[]>,
  paneSpeed: number,
  sameCaptureSync: Readonly<Record<string, SameCaptureSyncWindow>>,
): Record<string, EffectiveCaptureClock> {
  const clocks: Record<string, EffectiveCaptureClock> = {};
  for (const [cid, members] of byCapture.entries()) {
    const first = members[0];
    const sync = sameCaptureSync[cid] as SameCaptureSyncWindow | undefined;
    clocks[cid] = {
      captureId: cid,
      startSeconds: sync ? sync.commonStartSec : (first.startSec ?? undefined),
      endSeconds: sync ? sync.commonEndSec : (first.endSec ?? undefined),
      speed: paneSpeed,
      loop: first.loop,
      groupId: members.find((m) => m.groupId !== null)?.groupId ?? null,
      memberOffsetSec: first.offsetSec !== 0 ? first.offsetSec : undefined,
      consumerSlotIds: [...new Set(members.map((m) => m.slotId))],
    };
  }
  return clocks;
}

/**
 * Evaluate UD-02 clock compatibility and effective runtime windows across all
 * declared user input slots (`N >= 1`) and all contributing upstream branches.
 */
export function evaluatePaneClockPlan(
  pane: WorkspacePaneModel,
  slots: readonly DeclaredSlotRef[],
  inventory: VisualizationSourcesInventory | null,
  ownedDerivedLeases?: Readonly<Record<string, OwnedDerivedLease | null>>,
): PaneClockPlan {
  const effectiveSlots =
    slots.length > 0 ? slots : [{ slotId: "signal", label: "Signal" }];
  const ownedCtx: OwnedWalkContext | undefined = ownedDerivedLeases
    ? { paneId: pane.paneId, leases: ownedDerivedLeases }
    : undefined;
  const infos = effectiveSlots.map((slot, idx) =>
    buildSlotLineage(pane, slot, idx === 0, inventory, ownedCtx),
  );
  const lineageBySlot: Record<string, SlotLineageInfo> = {};
  for (const info of infos) lineageBySlot[info.slotId] = info;

  const byCapture = collectCaptureConstraints(infos);
  const uniqueCaptureIds = [...byCapture.keys()];
  const unmappableError = checkUnmappableDerived(infos);
  const rateError = unmappableError ?? checkUniformRate(byCapture);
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
    captureClocks: buildCaptureClocks(
      byCapture,
      pane.speed,
      syncResult.sameCaptureSync,
    ),
    sameCaptureSync: syncResult.sameCaptureSync,
  };
}
