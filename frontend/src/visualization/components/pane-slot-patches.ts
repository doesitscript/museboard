/**
 * Pure UI slot-patch and secondary-control helpers extracted from pane-sync.ts
 * to keep module size within lint limits.
 */

import type { VisualizationPluginDescriptor } from "../contracts";
import type {
  PaneSlotSelection,
  WorkspacePaneModel,
} from "../experiment-serializer";
import type { SecondarySlotControl } from "./InputControls";

export function buildSecondaryControls(
  descriptor: VisualizationPluginDescriptor | null,
  pane: WorkspacePaneModel,
  effectiveChannelMode: string,
): readonly SecondarySlotControl[] {
  return (descriptor?.userInputSlots.slice(1) ?? []).map((spec) => {
    const existing = pane.secondarySlots?.[spec.slotId];
    return {
      slotId: spec.slotId,
      label: spec.label,
      sourceValue: existing?.sourceValue ?? pane.sourceValue,
      channelModeId:
        existing?.channelModeId ??
        (spec.slotId === "right" && effectiveChannelMode === "ALL"
          ? "AF8"
          : effectiveChannelMode),
      startSeconds: existing?.startSeconds,
      endSeconds: existing?.endSeconds,
    };
  });
}

function primaryToSlotSelection(
  pane: WorkspacePaneModel,
  primaryCh: string,
): PaneSlotSelection {
  return {
    sourceValue: pane.sourceValue,
    channelModeId: primaryCh,
    logicalSourceId: pane.primaryLogicalSourceId ?? null,
    loop: pane.loop,
    speed: pane.speed,
    startSeconds: pane.startSeconds,
    endSeconds: pane.endSeconds,
    groupId: pane.groupId,
    memberOffsetSec: pane.memberOffsetSec,
    logicalTransformGraph: pane.logicalTransformGraph ?? null,
  };
}

function promotedPrimaryPatch(
  pane: WorkspacePaneModel,
  second: SecondarySlotControl,
  sec: PaneSlotSelection | undefined,
): Partial<WorkspacePaneModel> {
  return {
    sourceValue: second.sourceValue,
    channelModeId: second.channelModeId,
    primaryLogicalSourceId: sec?.logicalSourceId ?? null,
    loop: sec?.loop ?? pane.loop,
    speed: sec?.speed ?? pane.speed,
    startSeconds: sec?.startSeconds,
    endSeconds: sec?.endSeconds,
    groupId: sec?.groupId ?? null,
    memberOffsetSec: sec?.memberOffsetSec,
    logicalTransformGraph: sec?.logicalTransformGraph ?? null,
  };
}

export function buildSwapSlotsPatch(
  pane: WorkspacePaneModel,
  second: SecondarySlotControl,
  effectiveChannelMode: string,
): Partial<WorkspacePaneModel> {
  const primaryCh =
    effectiveChannelMode === "ALL" ? "AF7" : effectiveChannelMode;
  const sec = pane.secondarySlots?.[second.slotId];
  return {
    ...promotedPrimaryPatch(pane, second, sec),
    secondarySlots: {
      ...pane.secondarySlots,
      [second.slotId]: primaryToSlotSelection(pane, primaryCh),
    },
  };
}

export function buildSecondarySlotPatch(
  pane: WorkspacePaneModel,
  secondaryControls: readonly SecondarySlotControl[],
  slotId: string,
  patch: Partial<PaneSlotSelection>,
  effectiveChannelMode: string,
): Partial<WorkspacePaneModel> {
  const current = secondaryControls.find((s) => s.slotId === slotId);
  const existing = pane.secondarySlots?.[slotId];
  const nextSource =
    patch.sourceValue ?? current?.sourceValue ?? pane.sourceValue;
  const sourceChanged =
    patch.sourceValue !== undefined &&
    patch.sourceValue !== (existing?.sourceValue ?? current?.sourceValue);
  return {
    secondarySlots: {
      ...pane.secondarySlots,
      [slotId]: {
        ...(sourceChanged ? {} : existing),
        ...patch,
        sourceValue: nextSource,
        channelModeId:
          patch.channelModeId ?? current?.channelModeId ?? effectiveChannelMode,
      },
    },
  };
}

export function patchUniformPlayback(
  pane: WorkspacePaneModel,
  patch: Partial<{ readonly loop: boolean; readonly speed: number }>,
): Partial<WorkspacePaneModel> {
  if (!pane.secondarySlots) return patch;
  const secondarySlots = Object.fromEntries(
    Object.entries(pane.secondarySlots).map(([k, v]) => [
      k,
      { ...v, ...patch },
    ]),
  );
  return { ...patch, secondarySlots };
}
