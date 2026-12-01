/**
 * Shared types for pane-clock-policy.ts (UD-02, C15-A–C17-A).
 */

import type { IncompatibleInputError } from "./contracts";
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
  const captureIds: string[] = [];
  const offsetBySrc = new Map<string, number>();
  for (const grp of graph.logicalPlaybackGroups ?? []) {
    for (const m of grp.members) {
      offsetBySrc.set(m.logicalSourceId, m.memberOffsetSec);
    }
  }
  const steps = graph.logicalTransforms.map(
    (tx) => `${tx.transformId}${formatParamsBrief(tx.params)}`,
  );
  const branches: UpstreamBranchConstraint[] = [];
  for (const src of graph.logicalSources) {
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
      offsetSec: offsetBySrc.get(src.logicalId) ?? 0,
    });
  }
  return { captureIds, steps, branches, hasUnknownBranch: false };
}
