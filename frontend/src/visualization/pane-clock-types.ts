/**
 * Shared types for pane-clock-policy.ts (UD-02, C15-A–C17-A).
 */

import type { IncompatibleInputError } from "./contracts";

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
