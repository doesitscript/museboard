/**
 * Production Route A host-side EEG sandbox engine (W07 / W08).
 *
 * Pure source-time/event-driven Float64 engine owning feature extraction,
 * bounded property evolution, gap/reset semantics, transactional validation,
 * and a strictly bounded FIFO lineage ring (maxSteps=256, maxEvents=500, zero
 * raw EEG samples or per-pixel snapshots).
 */

import { computeWindowFeatures } from "./features";
import {
  DEFAULT_ENGINE_CONFIG,
  computeTargetProperties,
  createInitialProperties,
  recomputeStaticProperties,
  validateEngineConfig,
} from "./properties";
import {
  DEFAULT_AUDITED_PRESET_NAME,
  DEFAULT_MAPPING_ID,
  getAuditedPresetRecord,
  getMappingContract,
} from "./registry";
import type {
  SandboxEngineConfig,
  SandboxEngineState,
  SandboxLineageSnapshot,
  SandboxMappingContract,
  SandboxStepRecord,
  SandboxTraceEvent,
} from "./types";

export const MAX_LINEAGE_STEPS = 256;
export const MAX_LINEAGE_EVENTS = 500;

export { DEFAULT_ENGINE_CONFIG, validateEngineConfig };

function pushBounded<T>(list: T[], item: T, limit: number): void {
  list.push(item);
  if (list.length > limit) {
    list.splice(0, list.length - limit);
  }
}

export type EngineInputEvent =
  | {
      readonly kind: "config_change";
      readonly sourceTimeSec: number;
      readonly config: Partial<SandboxEngineConfig>;
    }
  | {
      readonly kind: "mapping_change";
      readonly sourceTimeSec: number;
      readonly mappingId: string;
    }
  | {
      readonly kind: "gap_start";
      readonly sourceTimeSec: number;
      readonly reason?: string;
    }
  | {
      readonly kind: "gap_end";
      readonly sourceTimeSec: number;
    }
  | {
      readonly kind: "reset";
      readonly sourceTimeSec: number;
      readonly reason?: string;
      readonly mappingId?: string;
      readonly config?: Partial<SandboxEngineConfig>;
    }
  | {
      readonly kind: "marker";
      readonly sourceTimeSec: number;
      readonly label: string;
      readonly markerKind: "point" | "range_start" | "range_end";
    };

export class ButterchurnSandboxEngine {
  private readonly instanceId: string;
  private contract: SandboxMappingContract;
  private state: SandboxEngineState;
  private pendingSamples: number[] = [];
  private pendingStartSourceTimeSec: number | null = null;
  private lastSampleEndTimeSec: number | null = null;
  private lastArrivalHostMs: number | null = null;
  private readonly recentSteps: SandboxStepRecord[] = [];
  private readonly recentEvents: SandboxTraceEvent[] = [];

  constructor(opts: {
    readonly instanceId: string;
    readonly mappingId?: string;
    readonly config?: Partial<SandboxEngineConfig>;
  }) {
    this.instanceId = opts.instanceId;
    this.contract = getMappingContract(opts.mappingId ?? DEFAULT_MAPPING_ID);
    const normalized = validateEngineConfig(opts.config, DEFAULT_ENGINE_CONFIG);
    this.state = {
      instanceId: this.instanceId,
      stepIndex: 0,
      eventIndex: 0,
      signalRenderCount: 0,
      lastSourceTimeSec: null,
      lastWindowRange: null,
      inGap: false,
      status: "waiting_for_first_input",
      presetName: this.contract.presetName,
      mappingId: this.contract.mappingId,
      config: normalized,
      lastFeatures: null,
      properties: createInitialProperties(this.contract),
    };
  }

  getState(): SandboxEngineState {
    return {
      ...this.state,
      config: { ...this.state.config },
      properties: { ...this.state.properties },
      lastFeatures: this.state.lastFeatures
        ? { ...this.state.lastFeatures }
        : null,
    };
  }

  getContract(): SandboxMappingContract {
    return this.contract;
  }

  getLastSampleEndTimeSec(): number | null {
    return this.lastSampleEndTimeSec;
  }

  getLineageSnapshot(): SandboxLineageSnapshot {
    const presetName = this.contract.presetName || DEFAULT_AUDITED_PRESET_NAME;
    const auditRec = getAuditedPresetRecord(presetName);
    return {
      schemaVersion: "1.0.0",
      exportedAt: new Date().toISOString(),
      instanceId: this.instanceId,
      presetName: this.contract.presetName,
      mappingId: this.contract.mappingId,
      complianceDisposition: auditRec?.disposition ?? "unsupported_excluded",
      contract: this.contract,
      config: { ...this.state.config },
      currentState: this.getState(),
      recentSteps: [...this.recentSteps],
      recentEvents: [...this.recentEvents],
      boundaries: {
        rawEegSamplesIncluded: false,
        pixelDataIncluded: false,
        stepRingCapacity: MAX_LINEAGE_STEPS,
        eventRingCapacity: MAX_LINEAGE_EVENTS,
      },
    };
  }

  pushSamples(
    samples: readonly number[],
    startSourceTimeSec: number,
    sampleRateHz = this.contract.defaultSampleRateHz,
    hostTimeMs = 0,
  ): { readonly emittedSteps: readonly SandboxStepRecord[] } {
    this.assertBatchValid(
      samples,
      startSourceTimeSec,
      sampleRateHz,
      hostTimeMs,
    );
    if (samples.length === 0) return { emittedSteps: [] };

    const dt = 1 / sampleRateHz;
    if (
      this.lastSampleEndTimeSec !== null &&
      startSourceTimeSec < this.lastSampleEndTimeSec - 1e-9
    ) {
      throw new Error(
        `Non-monotonic source time: batch starts at ${String(startSourceTimeSec)}s before prior ${String(this.lastSampleEndTimeSec)}s`,
      );
    }

    const gapThreshold = dt * this.contract.gapTimestampFactor;
    if (
      this.lastSampleEndTimeSec !== null &&
      startSourceTimeSec - this.lastSampleEndTimeSec > gapThreshold
    ) {
      this.recordGapTransition(
        startSourceTimeSec,
        hostTimeMs,
        "timestamp_discontinuity",
      );
    }

    this.lastArrivalHostMs = hostTimeMs;
    if (this.pendingSamples.length === 0) {
      this.pendingStartSourceTimeSec = startSourceTimeSec;
    }
    for (const sample of samples) {
      this.pendingSamples.push(sample);
    }
    this.lastSampleEndTimeSec = startSourceTimeSec + samples.length * dt;

    const emittedSteps: SandboxStepRecord[] = [];
    const winSize = this.contract.windowSamples;
    while (this.pendingSamples.length >= winSize) {
      const windowSamples = this.pendingSamples.slice(0, winSize);
      this.pendingSamples = this.pendingSamples.slice(winSize);
      const wStart = this.pendingStartSourceTimeSec ?? startSourceTimeSec;
      const wEnd = wStart + (winSize - 1) * dt;
      this.pendingStartSourceTimeSec = wStart + winSize * dt;
      emittedSteps.push(
        this.advanceWindow(windowSamples, wStart, wEnd, sampleRateHz),
      );
    }
    return { emittedSteps };
  }

  applyEvent(
    event: EngineInputEvent,
    hostTimeMs = 0,
  ): { readonly renderedSignal: boolean } {
    if (!Number.isFinite(event.sourceTimeSec) || !Number.isFinite(hostTimeMs)) {
      throw new Error("Non-finite timestamp in applyEvent");
    }
    switch (event.kind) {
      case "config_change":
        return this.handleConfigChange(event, hostTimeMs);
      case "mapping_change":
        return this.handleMappingChange(event, hostTimeMs);
      case "gap_start":
        this.recordGapStart(
          event.sourceTimeSec,
          hostTimeMs,
          event.reason ?? "explicit",
        );
        return { renderedSignal: false };
      case "gap_end":
        this.recordGapEnd(event.sourceTimeSec, hostTimeMs);
        return { renderedSignal: false };
      case "reset":
        this.handleReset(event, hostTimeMs);
        return { renderedSignal: false };
      case "marker":
        return this.handleMarker(event, hostTimeMs);
    }
  }

  onRenderTick(hostTimeMs: number): void {
    if (
      this.state.status === "active" &&
      this.lastArrivalHostMs !== null &&
      hostTimeMs - this.lastArrivalHostMs > this.contract.defaultGapTimeoutMs
    ) {
      this.recordGapStart(
        this.lastSampleEndTimeSec ?? this.state.lastSourceTimeSec ?? 0,
        hostTimeMs,
        "silent_timeout",
      );
    }
  }

  private assertBatchValid(
    samples: readonly number[],
    startSourceTimeSec: number,
    sampleRateHz: number,
    hostTimeMs: number,
  ): void {
    if (
      !Number.isFinite(startSourceTimeSec) ||
      !Number.isFinite(sampleRateHz) ||
      sampleRateHz <= 0 ||
      !Number.isFinite(hostTimeMs)
    ) {
      throw new Error("Invalid timing metadata in pushSamples");
    }
    for (let i = 0; i < samples.length; i += 1) {
      if (!Number.isFinite(samples[i])) {
        throw new Error(`Rejected non-finite sample at index ${String(i)}`);
      }
    }
  }

  private recordGapTransition(
    sourceTimeSec: number,
    hostTimeMs: number,
    reason: string,
  ): void {
    if (!this.state.inGap) {
      this.recordGapStart(sourceTimeSec, hostTimeMs, reason);
    }
    this.recordGapEnd(sourceTimeSec, hostTimeMs);
  }

  private recordGapStart(
    sourceTimeSec: number,
    hostTimeMs: number,
    reason: string,
  ): void {
    this.pendingSamples = [];
    this.pendingStartSourceTimeSec = null;
    if (this.state.inGap) return;
    const nextIdx = this.state.eventIndex + 1;
    this.state = {
      ...this.state,
      eventIndex: nextIdx,
      inGap: true,
      status: "missing_input",
    };
    pushBounded(
      this.recentEvents,
      {
        eventIndex: nextIdx,
        kind: "gap_start",
        sourceTimeSec,
        hostTimeMs,
        reason,
      },
      MAX_LINEAGE_EVENTS,
    );
  }

  private recordGapEnd(sourceTimeSec: number, hostTimeMs: number): void {
    this.pendingSamples = [];
    this.pendingStartSourceTimeSec = null;
    if (!this.state.inGap) return;
    const nextIdx = this.state.eventIndex + 1;
    this.state = {
      ...this.state,
      eventIndex: nextIdx,
      inGap: false,
      status: this.state.stepIndex > 0 ? "active" : "waiting_for_first_input",
    };
    pushBounded(
      this.recentEvents,
      {
        eventIndex: nextIdx,
        kind: "gap_end",
        sourceTimeSec,
        hostTimeMs,
      },
      MAX_LINEAGE_EVENTS,
    );
  }

  private advanceWindow(
    samples: readonly number[],
    wStart: number,
    wEnd: number,
    sampleRateHz: number,
  ): SandboxStepRecord {
    const features = computeWindowFeatures({
      samples,
      contract: this.contract,
      sampleRateHz,
      vRefUv: this.state.config.vRefUv,
      deadbandUv: this.state.config.deadbandUv,
    });
    const properties = computeTargetProperties({
      features,
      prevProperties: this.state.properties,
      config: this.state.config,
      contract: this.contract,
    });
    const stepIndex = this.state.stepIndex + 1;
    const stepRecord: SandboxStepRecord = {
      stepIndex,
      mappingId: this.contract.mappingId,
      presetName: this.contract.presetName,
      startSourceTimeSec: wStart,
      endSourceTimeSec: wEnd,
      features,
      properties,
    };
    this.state = {
      ...this.state,
      stepIndex,
      signalRenderCount: this.state.signalRenderCount + 1,
      lastSourceTimeSec: wEnd,
      lastWindowRange: [wStart, wEnd],
      inGap: false,
      status: "active",
      lastFeatures: features,
      properties,
    };
    pushBounded(this.recentSteps, stepRecord, MAX_LINEAGE_STEPS);
    return stepRecord;
  }

  private handleConfigChange(
    event: Extract<EngineInputEvent, { kind: "config_change" }>,
    hostTimeMs: number,
  ): { readonly renderedSignal: boolean } {
    const nextConfig = validateEngineConfig(event.config, this.state.config);
    const nextIdx = this.state.eventIndex + 1;
    const hasFeatures = this.state.lastFeatures !== null;
    const properties = this.state.lastFeatures
      ? recomputeStaticProperties({
          features: this.state.lastFeatures,
          currentProperties: this.state.properties,
          config: nextConfig,
          contract: this.contract,
        })
      : this.state.properties;
    this.state = {
      ...this.state,
      eventIndex: nextIdx,
      signalRenderCount: this.state.signalRenderCount + (hasFeatures ? 1 : 0),
      config: nextConfig,
      properties,
    };
    pushBounded(
      this.recentEvents,
      {
        eventIndex: nextIdx,
        kind: "config_change",
        sourceTimeSec: event.sourceTimeSec,
        hostTimeMs,
        config: nextConfig,
      },
      MAX_LINEAGE_EVENTS,
    );
    return { renderedSignal: hasFeatures };
  }

  private handleMappingChange(
    event: Extract<EngineInputEvent, { kind: "mapping_change" }>,
    hostTimeMs: number,
  ): { readonly renderedSignal: boolean } {
    const nextContract = getMappingContract(event.mappingId);
    if (nextContract.presetName !== this.contract.presetName) {
      throw new Error(
        `Cannot switch mapping across presets (${this.contract.presetName} -> ${nextContract.presetName}); use reset for preset changes.`,
      );
    }
    this.contract = nextContract;
    const nextIdx = this.state.eventIndex + 1;
    const baselineProps = createInitialProperties(nextContract);
    const hasFeatures = this.state.lastFeatures !== null;
    const nextProps = this.state.lastFeatures
      ? computeTargetProperties({
          features: this.state.lastFeatures,
          prevProperties: baselineProps,
          config: this.state.config,
          contract: nextContract,
        })
      : baselineProps;
    this.state = {
      ...this.state,
      eventIndex: nextIdx,
      signalRenderCount: this.state.signalRenderCount + (hasFeatures ? 1 : 0),
      mappingId: nextContract.mappingId,
      presetName: nextContract.presetName,
      properties: nextProps,
    };
    pushBounded(
      this.recentEvents,
      {
        eventIndex: nextIdx,
        kind: "mapping_change",
        sourceTimeSec: event.sourceTimeSec,
        hostTimeMs,
        mappingId: nextContract.mappingId,
        presetName: nextContract.presetName,
      },
      MAX_LINEAGE_EVENTS,
    );
    return { renderedSignal: hasFeatures };
  }

  private handleReset(
    event: Extract<EngineInputEvent, { kind: "reset" }>,
    hostTimeMs: number,
  ): void {
    const targetContract = event.mappingId
      ? getMappingContract(event.mappingId)
      : this.contract;
    const nextConfig = validateEngineConfig(event.config, this.state.config);
    this.contract = targetContract;
    this.pendingSamples = [];
    this.pendingStartSourceTimeSec = null;
    this.lastSampleEndTimeSec = null;
    this.lastArrivalHostMs = null;
    const nextIdx = this.state.eventIndex + 1;
    this.state = {
      ...this.state,
      stepIndex: 0,
      eventIndex: nextIdx,
      signalRenderCount: 0,
      lastSourceTimeSec: null,
      lastWindowRange: null,
      inGap: false,
      status: "waiting_for_first_input",
      presetName: targetContract.presetName,
      mappingId: targetContract.mappingId,
      config: nextConfig,
      lastFeatures: null,
      properties: createInitialProperties(targetContract),
    };
    pushBounded(
      this.recentEvents,
      {
        eventIndex: nextIdx,
        kind: "reset",
        sourceTimeSec: event.sourceTimeSec,
        hostTimeMs,
        reason: event.reason ?? "reset",
      },
      MAX_LINEAGE_EVENTS,
    );
  }

  private handleMarker(
    event: Extract<EngineInputEvent, { kind: "marker" }>,
    hostTimeMs: number,
  ): { readonly renderedSignal: boolean } {
    const nextIdx = this.state.eventIndex + 1;
    this.state = { ...this.state, eventIndex: nextIdx };
    pushBounded(
      this.recentEvents,
      {
        eventIndex: nextIdx,
        kind: "marker",
        sourceTimeSec: event.sourceTimeSec,
        hostTimeMs,
        label: event.label,
        markerKind: event.markerKind,
      },
      MAX_LINEAGE_EVENTS,
    );
    return { renderedSignal: false };
  }
}
