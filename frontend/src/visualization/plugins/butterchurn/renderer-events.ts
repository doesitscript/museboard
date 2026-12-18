/**
 * Sandbox event, config, ingest-discontinuity, preset switch, and marker helpers
 * extracted from renderer.ts to keep ButterchurnRenderer concise.
 */

import type {
  DataIngestEvent,
  MarkerOverlayItem,
  ResolvedSlotMeta,
  TimeSeriesFrame,
} from "../../contracts";
import type { ButterchurnConfig } from "./config";
import type { ButterchurnVisualizer } from "./runtime";
import type { ButterchurnSandboxEngine } from "./sandbox/engine";
import {
  buildCompliantPreset,
  resolveMappingForPreset,
} from "./sandbox/registry";
import type { SandboxProperties, StockPresetRecord } from "./sandbox/types";

function buildStreamSignature(
  event: DataIngestEvent,
  frame: TimeSeriesFrame,
): string {
  const playbackId = frame.replay?.playbackInstanceId ?? "live";
  const loopEpoch = frame.replay?.loopEpoch ?? 0;
  return `${event.streamOutputKey}:${String(event.streamEpoch)}:${playbackId}:${String(loopEpoch)}`;
}

function readBatchStartSec(
  frame: TimeSeriesFrame,
  fallbackSec: number,
): number {
  if (
    frame.sampleTimestampsUs.length > 0 &&
    Number.isFinite(frame.sampleTimestampsUs[0])
  ) {
    return frame.sampleTimestampsUs[0] / 1_000_000;
  }
  if (frame.elapsedSecs.length > 0 && Number.isFinite(frame.elapsedSecs[0])) {
    return frame.elapsedSecs[0];
  }
  return fallbackSec;
}

function readBatchEndSec(frame: TimeSeriesFrame, fallbackSec: number): number {
  const lastTs = frame.sampleTimestampsUs.at(-1);
  if (lastTs !== undefined && Number.isFinite(lastTs)) {
    return lastTs / 1_000_000;
  }
  const lastElapsed = frame.elapsedSecs.at(-1);
  if (lastElapsed !== undefined && Number.isFinite(lastElapsed)) {
    return lastElapsed;
  }
  return fallbackSec;
}

function syncStreamAndDiscontinuity(opts: {
  readonly event: DataIngestEvent;
  readonly frame: TimeSeriesFrame;
  readonly sandbox: ButterchurnSandboxEngine;
  readonly activeStreamSig: string | null;
  readonly fallbackSec: number;
  readonly pendingRenderSteps: SandboxProperties[];
}): { readonly pushedStart: number; readonly streamSig: string } {
  const { event, frame, sandbox, activeStreamSig, pendingRenderSteps } = opts;
  const startSec = readBatchStartSec(frame, opts.fallbackSec);
  const streamSig = buildStreamSignature(event, frame);

  if (activeStreamSig !== null && activeStreamSig !== streamSig) {
    sandbox.applyEvent({
      kind: "reset",
      reason: "source_switch",
      sourceTimeSec: startSec,
    });
    pendingRenderSteps.length = 0;
  } else if (
    frame.discontinuityBeforeFirstSample !== "none" ||
    frame.vizTransportDropCountBeforeBatch > 0
  ) {
    const reason =
      frame.vizTransportDropCountBeforeBatch > 0
        ? "viz_transport_drop"
        : frame.discontinuityBeforeFirstSample;
    sandbox.applyEvent({ kind: "gap_start", sourceTimeSec: startSec, reason });
    sandbox.applyEvent({ kind: "gap_end", sourceTimeSec: startSec });
  } else if (sandbox.getState().inGap) {
    sandbox.applyEvent({ kind: "gap_end", sourceTimeSec: startSec });
  }

  const lastEnd = sandbox.getLastSampleEndTimeSec();
  if (lastEnd !== null && startSec < lastEnd - 1e-9) {
    const safeRate =
      Number.isFinite(frame.sampleRateHz) && frame.sampleRateHz > 0
        ? frame.sampleRateHz
        : 256;
    if (lastEnd - startSec <= 0.5 / safeRate) {
      return { pushedStart: lastEnd, streamSig };
    }
    sandbox.applyEvent({
      kind: "reset",
      reason: "source_discontinuity",
      sourceTimeSec: startSec,
    });
    pendingRenderSteps.length = 0;
    return { pushedStart: startSec, streamSig };
  }
  return { pushedStart: startSec, streamSig };
}

export function processLeftTimeSeriesIngest(opts: {
  readonly event: DataIngestEvent;
  readonly sandbox: ButterchurnSandboxEngine;
  readonly activeStreamSig: string | null;
  readonly lastSourceTimeSec: number;
  readonly pendingRenderSteps: SandboxProperties[];
  readonly onTerminalPause: () => void;
}): {
  readonly handled: boolean;
  readonly lastSourceTimeSec: number;
  readonly nextStreamSig: string | null;
} {
  const { event, sandbox, pendingRenderSteps, onTerminalPause } = opts;
  const isTerminal =
    event.slotState === "ended" ||
    event.slotState === "gapped" ||
    event.slotState === "error";
  if (isTerminal && event.frame === null) {
    sandbox.applyEvent({
      kind: "gap_start",
      sourceTimeSec: opts.lastSourceTimeSec,
      reason: event.slotState,
    });
    pendingRenderSteps.length = 0;
    onTerminalPause();
    return {
      handled: true,
      lastSourceTimeSec: opts.lastSourceTimeSec,
      nextStreamSig: opts.activeStreamSig,
    };
  }
  if (event.frame?.kind !== "time_series" || event.frame.samples.length === 0) {
    return {
      handled: false,
      lastSourceTimeSec: opts.lastSourceTimeSec,
      nextStreamSig: opts.activeStreamSig,
    };
  }

  const frame: TimeSeriesFrame = event.frame;
  const { pushedStart, streamSig } = syncStreamAndDiscontinuity({
    event,
    frame,
    sandbox,
    activeStreamSig: opts.activeStreamSig,
    fallbackSec: opts.lastSourceTimeSec,
    pendingRenderSteps,
  });
  const values = frame.samples.map((row) => row[0] ?? 0);
  const { emittedSteps } = sandbox.pushSamples(
    values,
    pushedStart,
    frame.sampleRateHz,
    Date.now(),
  );
  const safeRate =
    Number.isFinite(frame.sampleRateHz) && frame.sampleRateHz > 0
      ? frame.sampleRateHz
      : 256;
  const nextSourceSec = readBatchEndSec(
    frame,
    pushedStart + values.length / safeRate,
  );
  for (const step of emittedSteps) {
    pendingRenderSteps.push({ ...step.properties });
  }
  return {
    handled: true,
    lastSourceTimeSec: nextSourceSec,
    nextStreamSig: streamSig,
  };
}

export function retainSlotStatesForBindings(
  prevBindings: Readonly<Record<string, ResolvedSlotMeta | null>>,
  prevStates: Readonly<Record<string, string>>,
  nextMeta: Readonly<Record<string, ResolvedSlotMeta | null>>,
): Record<string, string> {
  const nextStates: Record<string, string> = {};
  for (const [slotId, nextInfo] of Object.entries(nextMeta)) {
    const prevInfo = prevBindings[slotId];
    const prevState = prevStates[slotId];
    if (
      prevState &&
      nextInfo &&
      prevInfo?.streamOutputKey === nextInfo.streamOutputKey &&
      prevInfo.outputId === nextInfo.outputId &&
      prevInfo.streamEpoch === nextInfo.streamEpoch
    ) {
      nextStates[slotId] = prevState;
    }
  }
  return nextStates;
}

export function recordUnseenMarkers(
  markers: readonly MarkerOverlayItem[],
  seenMarkerIds: Set<string>,
  sandbox: ButterchurnSandboxEngine,
): void {
  for (const mk of markers) {
    const key = `${mk.id}:${String(mk.revision)}`;
    if (seenMarkerIds.has(key)) continue;
    seenMarkerIds.add(key);
    sandbox.applyEvent({
      kind: "marker",
      sourceTimeSec: mk.displayAtSeconds,
      label: mk.label,
      markerKind: mk.kind,
    });
  }
}

export function applySettingsConfigDiff(opts: {
  readonly nextConfig: ButterchurnConfig;
  readonly sandbox: ButterchurnSandboxEngine;
  readonly lastSourceTimeSec: number;
  readonly pendingRenderSteps: SandboxProperties[];
}): void {
  const { nextConfig, sandbox, lastSourceTimeSec, pendingRenderSteps } = opts;
  const curState = sandbox.getState();
  const cfgChanged =
    nextConfig.vRefUv !== curState.config.vRefUv ||
    nextConfig.deadbandUv !== curState.config.deadbandUv ||
    nextConfig.phaseGain !== curState.config.phaseGain ||
    nextConfig.colorPaletteMode !== curState.config.colorPaletteMode;
  if (!cfgChanged) return;
  const res = sandbox.applyEvent({
    kind: "config_change",
    sourceTimeSec: lastSourceTimeSec,
    config: {
      vRefUv: nextConfig.vRefUv,
      deadbandUv: nextConfig.deadbandUv,
      phaseGain: nextConfig.phaseGain,
      colorPaletteMode: nextConfig.colorPaletteMode,
    },
  });
  if (res.renderedSignal) {
    pendingRenderSteps.push({ ...sandbox.getState().properties });
  }
}

export function applyPresetSwitch(opts: {
  readonly presetName: string;
  readonly requestedMappingId: string | undefined;
  readonly config: ButterchurnConfig;
  readonly sandbox: ButterchurnSandboxEngine;
  readonly lastSourceTimeSec: number;
  readonly visualizer: ButterchurnVisualizer | null;
  readonly contextLost: boolean;
  readonly stockPresets: Readonly<Record<string, StockPresetRecord>>;
  readonly getProps: () => SandboxProperties;
}): ButterchurnConfig {
  const contract = resolveMappingForPreset(
    opts.presetName,
    opts.requestedMappingId,
  );
  const nextConfig: ButterchurnConfig = {
    ...opts.config,
    presetName: opts.presetName,
    mappingId: contract.mappingId,
    migratedFromPreset: undefined,
  };
  opts.sandbox.applyEvent({
    kind: "reset",
    reason: "preset_change",
    sourceTimeSec: opts.lastSourceTimeSec,
    mappingId: contract.mappingId,
    config: {
      vRefUv: nextConfig.vRefUv,
      deadbandUv: nextConfig.deadbandUv,
      phaseGain: nextConfig.phaseGain,
      colorPaletteMode: nextConfig.colorPaletteMode,
    },
  });
  if (opts.visualizer && !opts.contextLost) {
    const adapted = buildCompliantPreset(
      opts.presetName,
      opts.stockPresets,
      opts.getProps,
    );
    opts.visualizer.loadPreset(adapted, 0);
  }
  return nextConfig;
}

export function hasTerminalBoundSlot(
  bindings: Readonly<Record<string, ResolvedSlotMeta | null>>,
  slotStates: Readonly<Record<string, string>>,
): boolean {
  const keys = Object.keys(bindings).filter((k) => bindings[k] !== null);
  const activeKeys = keys.length > 0 ? keys : Object.keys(slotStates);
  return activeKeys.some((k) => {
    const s = slotStates[k];
    return s === "ended" || s === "gapped" || s === "error" || s === "paused";
  });
}

export function applyMappingSwitch(opts: {
  readonly mappingId: string;
  readonly config: ButterchurnConfig;
  readonly sandbox: ButterchurnSandboxEngine;
  readonly lastSourceTimeSec: number;
  readonly pendingRenderSteps: SandboxProperties[];
}): ButterchurnConfig {
  const res = opts.sandbox.applyEvent({
    kind: "mapping_change",
    sourceTimeSec: opts.lastSourceTimeSec,
    mappingId: opts.mappingId,
  });
  if (res.renderedSignal) {
    opts.pendingRenderSteps.push({ ...opts.sandbox.getState().properties });
  }
  return {
    ...opts.config,
    mappingId: opts.mappingId,
    migratedFromPreset: undefined,
  };
}
