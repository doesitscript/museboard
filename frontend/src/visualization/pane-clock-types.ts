/**
 * Shared types for pane-clock-policy.ts (UD-02, C15-A–C17-A).
 */

import type {
  ActiveOutputInventory,
  IncompatibleInputError,
  VisualizationSourcesInventory,
} from "./contracts";
import type { OwnedDerivedLease } from "./components/pane-derived-sync";
import type { LogicalTransformGraphSnapshot } from "./experiment-serializer";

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
  readonly groupId?: string | null;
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
  readonly explicitStartSec?: number | null;
  readonly explicitEndSec?: number | null;
  readonly explicitOffsetSec?: number | null;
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

export interface EffectiveCaptureClock {
  readonly captureId: string;
  readonly startSeconds: number | undefined;
  readonly endSeconds: number | null | undefined;
  readonly speed: number;
  readonly loop: boolean;
  readonly groupId: string | null;
  readonly memberOffsetSec: number | undefined;
  readonly consumerSlotIds: readonly string[];
}

export interface PaneClockPlan {
  readonly compatible: boolean;
  readonly error: IncompatibleInputError | null;
  readonly uniformSpeed: number;
  readonly uniqueCaptureIds: readonly string[];
  readonly isCrossRecording: boolean;
  readonly lineageBySlot: Readonly<Record<string, SlotLineageInfo>>;
  readonly effectiveBySlot: Readonly<Record<string, EffectiveSlotWindow>>;
  readonly captureClocks: Readonly<Record<string, EffectiveCaptureClock>>;
  readonly sameCaptureSync: Readonly<Record<string, SameCaptureSyncWindow>>;
}

export interface DerivedWalk {
  readonly captureIds: string[];
  readonly steps: string[];
  readonly branches: UpstreamBranchConstraint[];
  readonly hasUnknownBranch: boolean;
}

export function formatParamsBrief(
  params: Readonly<Record<string, unknown>>,
): string {
  const pairs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${String(v)}`);
  return pairs.length > 0 ? `(${pairs.join(", ")})` : "";
}

export function walkGraphSnapshot(
  graph: LogicalTransformGraphSnapshot,
): DerivedWalk {
  const offsetBySrc = new Map<string, number>();
  const groupBySrc = new Map<string, string>();
  for (const grp of graph.logicalPlaybackGroups ?? []) {
    for (const m of grp.members) {
      offsetBySrc.set(m.logicalSourceId, m.memberOffsetSec);
      groupBySrc.set(m.logicalSourceId, grp.logicalGroupId);
    }
  }
  const txById = new Map(
    graph.logicalTransforms.map((t) => [t.logicalTransformId, t]),
  );
  const srcById = new Map(graph.logicalSources.map((s) => [s.logicalId, s]));
  const captureIds: string[] = [];
  const steps: string[] = [];
  const branches: UpstreamBranchConstraint[] = [];
  const visitedTx = new Set<string>();
  let hasUnknownBranch = false;

  // C28-B / F34: Traverse ONLY from targetTransformId through reachable
  // inputRefs so unrelated panes in a snapshot never enter this pane's lineage.
  function visitTx(txId: string): void {
    if (visitedTx.has(txId)) return;
    visitedTx.add(txId);
    const tx = txById.get(txId);
    if (!tx) {
      hasUnknownBranch = true;
      return;
    }
    steps.push(`${tx.transformId}${formatParamsBrief(tx.params)}`);
    for (const ref of Object.values(tx.inputRefs)) {
      if (ref.refKind === "transform") {
        visitTx(ref.logicalId);
        continue;
      }
      const src = srcById.get(ref.logicalId);
      if (!src) {
        hasUnknownBranch = true;
        continue;
      }
      if (src.kind !== "capture" || !src.captureId) continue;
      if (!captureIds.includes(src.captureId)) captureIds.push(src.captureId);
      steps.push(`capture:${src.captureId}`);
      branches.push({
        captureId: src.captureId,
        streamKey: null,
        startSec: src.startSeconds ?? null,
        endSec: src.endSeconds ?? null,
        speed: src.speed ?? null,
        loop: src.loop ?? null,
        groupId: groupBySrc.get(src.logicalId) ?? null,
        offsetSec: offsetBySrc.get(src.logicalId) ?? 0,
      });
    }
  }

  visitTx(graph.targetTransformId);
  return { captureIds, steps, branches, hasUnknownBranch };
}

export interface OwnedWalkContext {
  readonly paneId: string;
  readonly leases: Readonly<Record<string, OwnedDerivedLease | null>>;
}

const EMPTY_WALK: DerivedWalk = {
  captureIds: [],
  steps: [],
  branches: [],
  hasUnknownBranch: false,
};

function mergeDerivedWalk(base: DerivedWalk, up: DerivedWalk): DerivedWalk {
  const captureIds = [...base.captureIds];
  for (const cid of up.captureIds) {
    if (!captureIds.includes(cid)) captureIds.push(cid);
  }
  return {
    captureIds,
    steps: [...base.steps, ...up.steps],
    branches: [...base.branches, ...up.branches],
    hasUnknownBranch: base.hasUnknownBranch || up.hasUnknownBranch,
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
    hasUnknownBranch: false,
  };
}

function walkOwnedFallback(
  streamKey: string,
  inventory: VisualizationSourcesInventory | null,
  visited: Set<string>,
  ownedCtx: OwnedWalkContext,
): DerivedWalk | null {
  const owned = ownedCtx.leases[`${ownedCtx.paneId}:${streamKey}`];
  if (!owned) return null;
  const liveOwned = inventory?.active_outputs.find(
    (o) => o.stream_output_key === owned.streamOutputKey,
  );
  if (liveOwned) {
    return walkInventoryDerived(
      owned.streamOutputKey,
      inventory,
      visited,
      ownedCtx,
    );
  }
  const snap = owned.outputSnapshot;
  const bindings = owned.remappedBindings ?? snap?.input_bindings;
  if (!snap || !bindings || Object.keys(bindings).length === 0) return null;
  const txStep = `${snap.transform_id ?? "transform"}${formatParamsBrief(snap.transform_params ?? {})}`;
  let acc: DerivedWalk = {
    captureIds: [],
    steps: [txStep],
    branches: [],
    hasUnknownBranch: false,
  };
  for (const binding of Object.values(bindings)) {
    acc = mergeDerivedWalk(
      acc,
      walkInventoryDerived(
        binding.stream_output_key,
        inventory,
        visited,
        ownedCtx,
      ),
    );
  }
  return acc;
}

export function walkInventoryDerived(
  streamKey: string,
  inventory: VisualizationSourcesInventory | null,
  visited = new Set<string>(),
  ownedCtx?: OwnedWalkContext,
): DerivedWalk {
  if (visited.has(streamKey)) return EMPTY_WALK;
  visited.add(streamKey);
  const out = inventory?.active_outputs.find(
    (o) => o.stream_output_key === streamKey,
  );
  if (!out) {
    if (ownedCtx) {
      const ownedWalk = walkOwnedFallback(
        streamKey,
        inventory,
        visited,
        ownedCtx,
      );
      if (ownedWalk) return ownedWalk;
    }
    return { ...EMPTY_WALK, steps: [streamKey], hasUnknownBranch: true };
  }
  if (out.resource_kind !== "transform") return leafWalkFromOutput(out);
  const txStep = `${out.transform_id ?? "transform"}${formatParamsBrief(out.transform_params ?? {})}`;
  const inputList = Object.values(out.input_bindings ?? {});
  let acc: DerivedWalk = {
    captureIds: [],
    steps: [txStep],
    branches: [],
    hasUnknownBranch: false,
  };
  for (const binding of inputList) {
    acc = mergeDerivedWalk(
      acc,
      walkInventoryDerived(
        binding.stream_output_key,
        inventory,
        visited,
        ownedCtx,
      ),
    );
  }
  if (inputList.length === 0 && out.capture_id) {
    return {
      captureIds: [out.capture_id],
      steps: acc.steps,
      branches: [leafWalkFromOutput(out).branches[0]],
      hasUnknownBranch: false,
    };
  }
  if (inputList.length === 0) return { ...acc, hasUnknownBranch: true };
  return acc;
}

export interface CaptureConstraintRef {
  readonly slotId: string;
  readonly label: string;
  readonly startSec: number | null;
  readonly endSec: number | null;
  readonly speed: number;
  readonly loop: boolean;
  readonly groupId: string | null;
  readonly offsetSec: number;
}

function areBranchWindowsUniform(
  branches: readonly UpstreamBranchConstraint[],
): boolean {
  const first = branches.at(0);
  if (!first) return true;
  return branches.every(
    (b) => b.startSec === first.startSec && b.endSec === first.endSec,
  );
}

function areBranchOffsetsUniform(
  branches: readonly UpstreamBranchConstraint[],
): boolean {
  const first = branches.at(0);
  if (!first) return true;
  return branches.every((b) => Math.abs(b.offsetSec - first.offsetSec) <= 1e-6);
}

function buildBranchConstraint(
  info: SlotLineageInfo,
  br: UpstreamBranchConstraint,
  opts: {
    readonly allowWindowOverride: boolean;
    readonly allowOffsetOverride: boolean;
    readonly allowGroupOverride: boolean;
  },
): CaptureConstraintRef {
  const startSec =
    opts.allowWindowOverride && info.explicitStartSec != null
      ? info.explicitStartSec
      : br.startSec;
  const endSec =
    opts.allowWindowOverride && info.explicitEndSec != null
      ? info.explicitEndSec
      : br.endSec;
  const offsetSec =
    opts.allowOffsetOverride && info.explicitOffsetSec != null
      ? info.explicitOffsetSec
      : br.offsetSec;
  const fallbackGroup = info.kind === "capture" ? info.groupId : null;
  const groupId =
    opts.allowGroupOverride && info.groupId !== null
      ? info.groupId
      : (br.groupId ?? fallbackGroup);
  return {
    slotId: info.slotId,
    label: info.label,
    startSec,
    endSec,
    speed: br.speed ?? info.speed,
    loop: br.loop ?? info.loop,
    groupId,
    offsetSec,
  };
}

export function collectCaptureConstraints(
  infos: readonly SlotLineageInfo[],
): Map<string, CaptureConstraintRef[]> {
  const byCapture = new Map<string, CaptureConstraintRef[]>();
  for (const info of infos) {
    const singleCaptureDerived =
      info.kind === "derived" && info.originatingCaptureIds.length === 1;
    const opts = {
      allowWindowOverride:
        singleCaptureDerived && areBranchWindowsUniform(info.branches),
      allowOffsetOverride:
        singleCaptureDerived && areBranchOffsetsUniform(info.branches),
      allowGroupOverride: singleCaptureDerived,
    };
    for (const br of info.branches) {
      if (!br.captureId) continue;
      const list = byCapture.get(br.captureId) ?? [];
      list.push(buildBranchConstraint(info, br, opts));
      byCapture.set(br.captureId, list);
    }
  }
  return byCapture;
}
