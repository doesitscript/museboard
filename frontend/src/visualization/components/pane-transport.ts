/**
 * Pane-level uniform transport dispatch and traceability hook extracted from
 * useVisualizationPane to keep file/function complexity within lint limits.
 */

import { useEffect, useMemo, useState } from "react";
import type {
  DriverMappingEntry,
  IncompatibleInputError,
  MarkerOverlayItem,
  VisualizationPluginDescriptor,
  VisualizationSourcesInventory,
} from "../contracts";
import type { WorkspacePaneModel } from "../experiment-serializer";
import type { MarkerOverlayChannel } from "../marker-channel";
import {
  evaluatePaneClockPlan,
  type PaneClockPlan,
} from "../pane-clock-policy";
import {
  buildPaneTraceabilityDetails,
  buildPaneTraceabilityEntries,
  type CaptureMarkerLoadState,
  type InputTraceDetail,
  type SlotLiveTelemetry,
} from "../pane-traceability";
import type { PlaybackManager } from "../playback-manager";

/**
 * Convert a desired capture-time coordinate to the backend replay/group command
 * coordinate (`at_seconds`). Both `CaptureReplayInstance.apply_control` and
 * `sync_from_group` add `member_offset_sec` once to `at_seconds`, so the
 * frontend subtracts `memberOffsetSec` exactly once at dispatch (C17-B).
 */
export function captureToBackendCommandSec(
  desiredCaptureSec: number,
  memberOffsetSec: number,
): number {
  return Math.max(0, desiredCaptureSec - memberOffsetSec);
}

function computeSecondarySeekAt(
  secOriginCap: number,
  secEnd: number | null | undefined,
  seekDelta: number,
): number {
  const rawCap = Math.max(secOriginCap, secOriginCap + seekDelta);
  if (secEnd !== undefined && secEnd !== null) return Math.min(secEnd, rawCap);
  return rawCap;
}

function buildPrimaryExtras(
  pane: WorkspacePaneModel,
  primarySlotId: string,
  clockPlan: PaneClockPlan,
  action: "play" | "pause" | "restart" | "seek",
  extras: { at_seconds?: number; speed?: number; loop?: boolean },
) {
  if (action !== "seek" || extras.at_seconds === undefined) return extras;
  const eff = clockPlan.effectiveBySlot[primarySlotId] as
    PaneClockPlan["effectiveBySlot"][string] | undefined;
  const offset = eff?.memberOffsetSec ?? pane.memberOffsetSec ?? 0;
  return {
    ...extras,
    at_seconds: captureToBackendCommandSec(extras.at_seconds, offset),
  };
}

function buildSecondaryExtras(
  pane: WorkspacePaneModel,
  clockPlan: PaneClockPlan,
  slotId: string,
  seekDelta: number | null,
  extras: { at_seconds?: number; speed?: number; loop?: boolean },
) {
  if (seekDelta === null) return extras;
  const secSel = pane.secondarySlots?.[slotId];
  const eff = clockPlan.effectiveBySlot[slotId] as
    PaneClockPlan["effectiveBySlot"][string] | undefined;
  const originCap = eff?.startSeconds ?? secSel?.startSeconds ?? 0;
  const offset = eff?.memberOffsetSec ?? secSel?.memberOffsetSec ?? 0;
  const end = eff?.endSeconds ?? secSel?.endSeconds;
  const desiredSecCap = computeSecondarySeekAt(originCap, end, seekDelta);
  return {
    ...extras,
    at_seconds: captureToBackendCommandSec(desiredSecCap, offset),
  };
}

function computePrimaryOriginCap(
  pane: WorkspacePaneModel,
  primarySlotId: string,
  clockPlan: PaneClockPlan,
): number {
  const primaryEff = clockPlan.effectiveBySlot[primarySlotId] as
    PaneClockPlan["effectiveBySlot"][string] | undefined;
  return primaryEff?.startSeconds ?? pane.startSeconds ?? 0;
}

export function dispatchReplayControl(opts: {
  readonly replayId: string | null;
  readonly secondaryReplayIds: Readonly<Record<string, string | null>>;
  readonly pane: WorkspacePaneModel;
  readonly primarySlotId: string;
  readonly clockPlan: PaneClockPlan;
  readonly playbackManager: PlaybackManager;
  readonly action: "play" | "pause" | "restart" | "seek";
  readonly extras: { at_seconds?: number; speed?: number; loop?: boolean };
  readonly setIncompatibleError: (
    err: IncompatibleInputError | string | null,
  ) => void;
}): void {
  const send = (
    target: string,
    extras: { at_seconds?: number; speed?: number; loop?: boolean },
  ) => {
    void opts.playbackManager
      .control(target, { action: opts.action, ...extras })
      .catch((err: unknown) => {
        opts.setIncompatibleError(
          err instanceof Error ? err.message : "Replay control failed",
        );
      });
  };
  const sentTargets = new Set<string>();
  if (opts.replayId) {
    const primaryTarget = opts.pane.groupId ?? opts.replayId;
    sentTargets.add(primaryTarget);
    send(
      primaryTarget,
      buildPrimaryExtras(
        opts.pane,
        opts.primarySlotId,
        opts.clockPlan,
        opts.action,
        opts.extras,
      ),
    );
  }
  const primaryOriginCap = computePrimaryOriginCap(
    opts.pane,
    opts.primarySlotId,
    opts.clockPlan,
  );
  const seekDelta =
    opts.action === "seek" && opts.extras.at_seconds !== undefined
      ? opts.extras.at_seconds - primaryOriginCap
      : null;

  for (const [slotId, pbId] of Object.entries(opts.secondaryReplayIds)) {
    if (!pbId) continue;
    const target = opts.pane.secondarySlots?.[slotId]?.groupId ?? pbId;
    if (sentTargets.has(target)) continue;
    sentTargets.add(target);
    send(
      target,
      buildSecondaryExtras(
        opts.pane,
        opts.clockPlan,
        slotId,
        seekDelta,
        opts.extras,
      ),
    );
  }
}

export function usePaneTraceabilityState(opts: {
  readonly pane: WorkspacePaneModel;
  readonly descriptor: VisualizationPluginDescriptor | null;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly mappingEntries: readonly DriverMappingEntry[];
  readonly slotTelemetry: Readonly<
    Record<string, SlotLiveTelemetry | undefined>
  >;
}): {
  readonly clockPlan: PaneClockPlan;
  readonly combinedMappingEntries: readonly DriverMappingEntry[];
  readonly traceDetails: readonly InputTraceDetail[];
} {
  const {
    pane,
    descriptor,
    inventory,
    markerChannel,
    mappingEntries,
    slotTelemetry,
  } = opts;
  const [markerStatesByCapture, setMarkerStatesByCapture] = useState<
    Readonly<Record<string, CaptureMarkerLoadState>>
  >({});
  const slots = useMemo(
    () => descriptor?.userInputSlots ?? [{ slotId: "signal", label: "Signal" }],
    [descriptor],
  );
  const clockPlan = useMemo(
    () => evaluatePaneClockPlan(pane, slots, inventory),
    [inventory, pane, slots],
  );
  const captureIdsKey = clockPlan.uniqueCaptureIds.join(",");

  useEffect(() => {
    if (!markerChannel || clockPlan.uniqueCaptureIds.length === 0) return;
    let alive = true;
    const loadingMap: Record<string, CaptureMarkerLoadState> = {};
    for (const cid of clockPlan.uniqueCaptureIds) {
      loadingMap[cid] = { status: "loading", items: [] };
    }
    setMarkerStatesByCapture(loadingMap);
    void Promise.all(
      clockPlan.uniqueCaptureIds.map(async (cid) => {
        try {
          const items = await markerChannel.loadOverlays({ captureId: cid });
          return [cid, { status: "loaded" as const, items }] as const;
        } catch (err: unknown) {
          return [
            cid,
            {
              status: "error" as const,
              items: [] as readonly MarkerOverlayItem[],
              errorMessage:
                err instanceof Error ? err.message : "Failed to load markers",
            },
          ] as const;
        }
      }),
    ).then((pairs) => {
      if (!alive) return;
      const next: Record<string, CaptureMarkerLoadState> = {};
      for (const [cid, state] of pairs) next[cid] = state;
      setMarkerStatesByCapture(next);
    });
    return () => {
      alive = false;
    };
  }, [captureIdsKey, clockPlan.uniqueCaptureIds, markerChannel]);

  const combinedMappingEntries = useMemo(() => {
    const trace = buildPaneTraceabilityEntries({
      pane,
      slots,
      plan: clockPlan,
      inventory,
      markerStatesByCapture,
      slotTelemetry,
    });
    return [...mappingEntries, ...trace];
  }, [
    clockPlan,
    inventory,
    mappingEntries,
    markerStatesByCapture,
    pane,
    slotTelemetry,
    slots,
  ]);

  const traceDetails = useMemo(
    () =>
      buildPaneTraceabilityDetails({
        pane,
        slots,
        plan: clockPlan,
        inventory,
        markerStatesByCapture,
        slotTelemetry,
      }),
    [clockPlan, inventory, markerStatesByCapture, pane, slotTelemetry, slots],
  );

  return { clockPlan, combinedMappingEntries, traceDetails };
}
