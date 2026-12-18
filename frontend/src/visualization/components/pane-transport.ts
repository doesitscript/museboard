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
import type { OwnedDerivedLease } from "./pane-derived-sync";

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

function clockMetaFromCapture(
  capClock: PaneClockPlan["captureClocks"][string] | undefined,
): {
  readonly originCap: number;
  readonly end: number | null | undefined;
  readonly offset: number;
  readonly groupId: string | null;
} {
  return {
    originCap: capClock?.startSeconds ?? 0,
    end: capClock?.endSeconds,
    offset: capClock?.memberOffsetSec ?? 0,
    groupId: capClock?.groupId ?? null,
  };
}

function clockMetaFromSlot(
  eff: PaneClockPlan["effectiveBySlot"][string] | undefined,
  fallback: {
    readonly startSeconds?: number | null;
    readonly endSeconds?: number | null;
    readonly memberOffsetSec?: number | null;
    readonly groupId?: string | null;
  },
): {
  readonly originCap: number;
  readonly end: number | null | undefined;
  readonly offset: number;
  readonly groupId: string | null;
} {
  return {
    originCap: eff?.startSeconds ?? fallback.startSeconds ?? 0,
    end: eff?.endSeconds ?? fallback.endSeconds,
    offset: eff?.memberOffsetSec ?? fallback.memberOffsetSec ?? 0,
    groupId: fallback.groupId ?? eff?.groupId ?? null,
  };
}

function resolvePrimaryClockMeta(
  pane: WorkspacePaneModel,
  primarySlotId: string,
  clockPlan: PaneClockPlan,
): {
  readonly originCap: number;
  readonly offset: number;
  readonly groupId: string | null;
} {
  const primaryLineage = clockPlan.lineageBySlot[primarySlotId] as
    PaneClockPlan["lineageBySlot"][string] | undefined;
  const primaryCapId = primaryLineage?.originatingCaptureIds.at(0);
  if (primaryCapId && primaryCapId in clockPlan.captureClocks) {
    const m = clockMetaFromCapture(clockPlan.captureClocks[primaryCapId]);
    return {
      originCap: m.originCap,
      offset: m.offset,
      groupId: m.groupId ?? pane.groupId ?? null,
    };
  }
  const eff = clockPlan.effectiveBySlot[primarySlotId] as
    PaneClockPlan["effectiveBySlot"][string] | undefined;
  const m = clockMetaFromSlot(eff, pane);
  return { originCap: m.originCap, offset: m.offset, groupId: pane.groupId };
}

function resolveSecondaryClockMeta(
  key: string,
  pane: WorkspacePaneModel,
  clockPlan: PaneClockPlan,
): {
  readonly originCap: number;
  readonly end: number | null | undefined;
  readonly offset: number;
  readonly groupId: string | null;
} {
  if (key.startsWith("cap:")) {
    return clockMetaFromCapture(clockPlan.captureClocks[key.slice(4)]);
  }
  const eff = clockPlan.effectiveBySlot[key] as
    PaneClockPlan["effectiveBySlot"][string] | undefined;
  return clockMetaFromSlot(eff, pane.secondarySlots?.[key] ?? {});
}

function buildPrimaryExtras(
  primaryOffset: number,
  action: "play" | "pause" | "restart" | "seek",
  extras: { at_seconds?: number; speed?: number; loop?: boolean },
) {
  if (action !== "seek" || extras.at_seconds === undefined) return extras;
  return {
    ...extras,
    at_seconds: captureToBackendCommandSec(extras.at_seconds, primaryOffset),
  };
}

function buildSecondaryExtras(
  meta: ReturnType<typeof resolveSecondaryClockMeta>,
  seekDelta: number | null,
  extras: { at_seconds?: number; speed?: number; loop?: boolean },
) {
  if (seekDelta === null) return extras;
  const desiredSecCap = computeSecondarySeekAt(
    meta.originCap,
    meta.end,
    seekDelta,
  );
  return {
    ...extras,
    at_seconds: captureToBackendCommandSec(desiredSecCap, meta.offset),
  };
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
  const primaryMeta = resolvePrimaryClockMeta(
    opts.pane,
    opts.primarySlotId,
    opts.clockPlan,
  );
  const sentTargets = new Set<string>();
  if (opts.replayId) {
    const primaryTarget = primaryMeta.groupId ?? opts.replayId;
    sentTargets.add(primaryTarget);
    send(
      primaryTarget,
      buildPrimaryExtras(primaryMeta.offset, opts.action, opts.extras),
    );
  }
  const seekDelta =
    opts.action === "seek" && opts.extras.at_seconds !== undefined
      ? opts.extras.at_seconds - primaryMeta.originCap
      : null;

  for (const [key, pbId] of Object.entries(opts.secondaryReplayIds)) {
    if (!pbId) continue;
    const meta = resolveSecondaryClockMeta(key, opts.pane, opts.clockPlan);
    const target = meta.groupId ?? pbId;
    if (sentTargets.has(target)) continue;
    sentTargets.add(target);
    send(target, buildSecondaryExtras(meta, seekDelta, opts.extras));
  }
}

export function usePaneTraceabilityState(opts: {
  readonly pane: WorkspacePaneModel;
  readonly descriptor: VisualizationPluginDescriptor | null;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly ownedDerivedLeases?: Readonly<
    Record<string, OwnedDerivedLease | null>
  >;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly mappingEntries: readonly DriverMappingEntry[];
  readonly instanceTraceDetails?: readonly InputTraceDetail[];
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
    ownedDerivedLeases,
    markerChannel,
    mappingEntries,
    instanceTraceDetails,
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
    () => evaluatePaneClockPlan(pane, slots, inventory, ownedDerivedLeases),
    [inventory, ownedDerivedLeases, pane, slots],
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
    () => [
      ...(instanceTraceDetails ?? []),
      ...buildPaneTraceabilityDetails({
        pane,
        slots,
        plan: clockPlan,
        inventory,
        markerStatesByCapture,
        slotTelemetry,
      }),
    ],
    [
      clockPlan,
      instanceTraceDetails,
      inventory,
      markerStatesByCapture,
      pane,
      slotTelemetry,
      slots,
    ],
  );

  return { clockPlan, combinedMappingEntries, traceDetails };
}
