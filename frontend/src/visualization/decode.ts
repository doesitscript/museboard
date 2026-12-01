/**
 * Strict runtime decoders for StreamEnvelope, TypedSignalFrame, and ExperimentSpec.
 *
 * Capability: visualization workspace (Phase 2). Rejects NaN, Infinity, malformed
 * shapes, and mismatched coordinate/channel lengths under strict TypeScript.
 */

import type {
  CanonicalBands,
  ChannelAggregationKind,
  ChannelMeta,
  ChannelSpectrum,
  ChannelUnits,
  DerivationProvenance,
  ElapsedOrigin,
  NumericValidityStatus,
  PsdSpectrumFrame,
  ReplayPositionMeta,
  ResetReason,
  ResidualMeta,
  SourceDiscontinuityReason,
  StreamEnvelope,
  TimeSeriesFrame,
  TimestampSource,
  TypedSignalFrame,
  WindowCoordinate,
} from "./contracts";
import {
  decodeRelationalMetrics,
  decodeSignedSpectralDelta,
} from "./decode-delta";
import {
  asBool,
  asEnum,
  asFinite,
  asFiniteArray,
  asInt,
  asIntArray,
  asNonNegFinite,
  asObj,
  asOptFinite,
  asOptStr,
  asPosFinite,
  asStr,
  asStringArray,
  type Obj,
} from "./decode-primitives";

export {
  decodeExperimentRecord,
  decodeExperimentSpec,
  decodeExperimentSummary,
} from "./decode-experiments";

const TIMESTAMP_SOURCES: readonly TimestampSource[] = [
  "sample-relative",
  "sdk-source",
];
const ELAPSED_ORIGINS: readonly ElapsedOrigin[] = [
  "capture_start",
  "live_session_start",
];
const DISCONTINUITIES: readonly SourceDiscontinuityReason[] = [
  "none",
  "channel_layout_change",
  "sample_clock_discontinuity",
  "host_arrival_gap",
];
const RESET_REASONS: readonly ResetReason[] = [
  "seek",
  "loop_wrap",
  "source_switch",
  "config_change",
  "source_discontinuity",
  "viz_queue_drop",
];
const VALIDITY_STATUSES: readonly NumericValidityStatus[] = [
  "valid",
  "warming_up",
  "flat",
  "insufficient_data",
  "gapped",
  "viz_queue_drop",
  "zero_denominator",
  "blocked_independent_clocks",
  "blocked_independent_streams",
];
const AGGREGATIONS: readonly ChannelAggregationKind[] = [
  "single_channel",
  "multi_channel_independent",
  "pre_fft_waveform_mean",
  "post_fft_power_mean",
];
const UNITS: readonly ChannelUnits[] = ["uV", "G", "dps", "au"];

function decodeProvenance(raw: unknown): DerivationProvenance {
  const o = asObj(raw, "provenance");
  return {
    streamOutputKey: asStr(o.streamOutputKey, "provenance.streamOutputKey"),
    producerId: asStr(o.producerId, "provenance.producerId"),
    producerVersion: asStr(o.producerVersion, "provenance.producerVersion"),
    sourceRunId: asOptStr(o.sourceRunId, "provenance.sourceRunId"),
    captureId: asOptStr(o.captureId, "provenance.captureId"),
    inputOutputKeys: Array.isArray(o.inputOutputKeys)
      ? asStringArray(o.inputOutputKeys, "provenance.inputOutputKeys")
      : [],
    paramsHash: asStr(o.paramsHash, "provenance.paramsHash"),
  };
}

function decodeReplay(raw: unknown): ReplayPositionMeta | null {
  if (raw === null || raw === undefined) return null;
  const o = asObj(raw, "replay");
  const speed = asPosFinite(o.speed, "replay.speed");
  if (speed > 4.0) {
    throw new Error("replay.speed must be <= 4.0");
  }
  return {
    playbackInstanceId: asStr(
      o.playbackInstanceId,
      "replay.playbackInstanceId",
    ),
    playbackGroupId: asOptStr(o.playbackGroupId, "replay.playbackGroupId"),
    playbackPositionSec: asNonNegFinite(
      o.playbackPositionSec,
      "replay.playbackPositionSec",
    ),
    loopEpoch: asInt(o.loopEpoch, "replay.loopEpoch"),
    speed,
    paused: asBool(o.paused, "replay.paused"),
  };
}

function decodeWindow(raw: unknown, label: string): WindowCoordinate {
  const o = asObj(raw, label);
  return {
    startSequence: asInt(o.startSequence, `${label}.startSequence`),
    endSequence: asInt(o.endSequence, `${label}.endSequence`),
    startSampleTimestampUs: asInt(
      o.startSampleTimestampUs,
      `${label}.startSampleTimestampUs`,
    ),
    endSampleTimestampUs: asInt(
      o.endSampleTimestampUs,
      `${label}.endSampleTimestampUs`,
    ),
    timestampSource: asEnum(
      o.timestampSource,
      TIMESTAMP_SOURCES,
      `${label}.timestampSource`,
    ),
    centerElapsedSec: asNonNegFinite(
      o.centerElapsedSec,
      `${label}.centerElapsedSec`,
    ),
    elapsedOrigin: asEnum(
      o.elapsedOrigin,
      ELAPSED_ORIGINS,
      `${label}.elapsedOrigin`,
    ),
    windowSampleCount: asInt(
      o.windowSampleCount,
      `${label}.windowSampleCount`,
      1,
    ),
    replay: decodeReplay(o.replay),
  };
}

function decodeBands(raw: unknown, label: string): CanonicalBands | null {
  if (raw === null || raw === undefined) return null;
  const o = asObj(raw, label);
  return {
    delta: asNonNegFinite(o.delta, `${label}.delta`),
    theta: asNonNegFinite(o.theta, `${label}.theta`),
    alpha: asNonNegFinite(o.alpha, `${label}.alpha`),
    beta: asNonNegFinite(o.beta, `${label}.beta`),
    gamma: asNonNegFinite(o.gamma, `${label}.gamma`),
  };
}

function decodeChannelMeta(raw: unknown, idx: number): ChannelMeta {
  const o = asObj(raw, `channels[${String(idx)}]`);
  return {
    channelId: asStr(o.channelId, "channel.channelId"),
    label: asStr(o.label, "channel.label"),
    units: asEnum(o.units, UNITS, "channel.units"),
    aggregationKind: asEnum(
      o.aggregationKind,
      AGGREGATIONS,
      "channel.aggregationKind",
    ),
  };
}

function decodeTimeSeries(o: Obj): TimeSeriesFrame {
  if (o.schemaVersion !== 1)
    throw new Error("Unsupported TimeSeriesFrame schema");
  if (!Array.isArray(o.channels) || o.channels.length === 0) {
    throw new Error("TimeSeriesFrame requires nonempty channels");
  }
  const channels = o.channels.map(decodeChannelMeta);
  const seqs = asIntArray(o.sampleSequences, "sampleSequences", 0);
  const tsUs = asIntArray(o.sampleTimestampsUs, "sampleTimestampsUs", 0);
  const elapsed = asFiniteArray(o.elapsedSecs, "elapsedSecs");
  if (
    !Array.isArray(o.samples) ||
    o.samples.length === 0 ||
    o.samples.length > 64
  ) {
    throw new Error("TimeSeriesFrame samples must contain 1..64 rows");
  }
  if (
    seqs.length !== o.samples.length ||
    tsUs.length !== o.samples.length ||
    elapsed.length !== o.samples.length
  ) {
    throw new Error(
      "TimeSeriesFrame coordinate arrays must match sample count",
    );
  }
  const samples = o.samples.map((row, rIdx) => {
    const arr = asFiniteArray(row, `samples[${String(rIdx)}]`);
    if (arr.length !== channels.length) {
      throw new Error("Sample row width must match channels length");
    }
    return arr;
  });
  return {
    schemaVersion: 1,
    kind: "time_series",
    domain: asEnum(
      o.domain,
      ["raw_signal", "waveform_residual"] as const,
      "domain",
    ),
    streamEpoch: asInt(o.streamEpoch, "streamEpoch"),
    provenance: decodeProvenance(o.provenance),
    sampleRateHz: asPosFinite(o.sampleRateHz, "sampleRateHz"),
    timestampSource: asEnum(
      o.timestampSource,
      TIMESTAMP_SOURCES,
      "timestampSource",
    ),
    elapsedOrigin: asEnum(o.elapsedOrigin, ELAPSED_ORIGINS, "elapsedOrigin"),
    replay: decodeReplay(o.replay),
    discontinuityBeforeFirstSample: asEnum(
      o.discontinuityBeforeFirstSample,
      DISCONTINUITIES,
      "discontinuityBeforeFirstSample",
    ),
    gapDurationBeforeFirstSampleSec: asNonNegFinite(
      o.gapDurationBeforeFirstSampleSec,
      "gapDurationBeforeFirstSampleSec",
    ),
    vizTransportDropCountBeforeBatch: asInt(
      o.vizTransportDropCountBeforeBatch,
      "vizTransportDropCountBeforeBatch",
    ),
    channels,
    sampleSequences: seqs,
    sampleTimestampsUs: tsUs,
    elapsedSecs: elapsed,
    samples,
    residualMeta: decodeResidualMeta(o.residualMeta),
  };
}

function decodeResidualMeta(raw: unknown): ResidualMeta | null {
  if (raw === null || raw === undefined) return null;
  const o = asObj(raw, "residualMeta");
  return {
    alignmentMode: asEnum(
      o.alignmentMode,
      ["shared_clock", "linked_playback_offset"] as const,
      "residualMeta.alignmentMode",
    ),
    syncOffsetUs: asInt(o.syncOffsetUs, "residualMeta.syncOffsetUs", -1e15),
    appliedSampleLag: asInt(
      o.appliedSampleLag,
      "residualMeta.appliedSampleLag",
      -1e9,
    ),
    subSampleResidualUs: asFinite(
      o.subSampleResidualUs,
      "residualMeta.subSampleResidualUs",
    ),
  };
}

function decodeChannelSpectrum(raw: unknown, idx: number): ChannelSpectrum {
  const o = asObj(raw, `channels[${String(idx)}]`);
  return {
    channelId: asStr(o.channelId, "channelSpectrum.channelId"),
    aggregationKind: asEnum(
      o.aggregationKind,
      AGGREGATIONS,
      "channelSpectrum.aggregationKind",
    ),
    status: asEnum(o.status, VALIDITY_STATUSES, "channelSpectrum.status"),
    psdUv2PerHz:
      o.psdUv2PerHz === null || o.psdUv2PerHz === undefined
        ? null
        : asFiniteArray(o.psdUv2PerHz, "channelSpectrum.psdUv2PerHz"),
    bandsUv2: decodeBands(o.bandsUv2, "bandsUv2"),
    bandsRelative: decodeBands(o.bandsRelative, "bandsRelative"),
    centroidHz: asOptFinite(o.centroidHz, "centroidHz"),
    spectralEntropy: asOptFinite(o.spectralEntropy, "spectralEntropy"),
    dominantHz: asOptFinite(o.dominantHz, "dominantHz"),
  };
}

function decodePsdSpectrum(o: Obj): PsdSpectrumFrame {
  if (o.schemaVersion !== 1)
    throw new Error("Unsupported PsdSpectrumFrame schema");
  if (!Array.isArray(o.channels) || o.channels.length === 0) {
    throw new Error("PsdSpectrumFrame requires nonempty channels");
  }
  const frequenciesHz = asFiniteArray(o.frequenciesHz, "frequenciesHz");
  if (frequenciesHz.length === 0) {
    throw new Error("PsdSpectrumFrame requires nonempty frequenciesHz");
  }
  const channels = o.channels.map(decodeChannelSpectrum);
  for (const ch of channels) {
    if (
      ch.psdUv2PerHz !== null &&
      ch.psdUv2PerHz.length !== frequenciesHz.length
    ) {
      throw new Error("Channel psdUv2PerHz length must match frequenciesHz");
    }
  }
  return {
    schemaVersion: 1,
    kind: "psd_spectrum",
    inputDomain: asEnum(
      o.inputDomain,
      ["raw_signal", "waveform_residual"] as const,
      "inputDomain",
    ),
    streamEpoch: asInt(o.streamEpoch, "streamEpoch"),
    window: decodeWindow(o.window, "window"),
    provenance: decodeProvenance(o.provenance),
    sampleRateHz: asPosFinite(o.sampleRateHz, "sampleRateHz"),
    windowSamples: asInt(o.windowSamples, "windowSamples", 1),
    hopSamples: asInt(o.hopSamples, "hopSamples", 1),
    windowFn: asEnum(o.windowFn, ["hann_periodic"] as const, "windowFn"),
    detrend: asEnum(o.detrend, ["constant", "none"] as const, "detrend"),
    scaling: asEnum(o.scaling, ["density"] as const, "scaling"),
    units: asEnum(o.units, ["uV^2/Hz"] as const, "units"),
    frequenciesHz,
    channels,
  };
}

export function decodeSignalFrame(raw: unknown): TypedSignalFrame {
  const o = asObj(raw, "TypedSignalFrame");
  switch (o.kind) {
    case "time_series":
      return decodeTimeSeries(o);
    case "psd_spectrum":
      return decodePsdSpectrum(o);
    case "signed_spectral_delta":
      return decodeSignedSpectralDelta(o, decodeWindow, decodeProvenance);
    case "relational_metrics":
      return decodeRelationalMetrics(o, decodeWindow, decodeProvenance);
    default:
      throw new Error(`Unknown TypedSignalFrame kind: ${String(o.kind)}`);
  }
}

export function decodeStreamEnvelope(raw: unknown): StreamEnvelope {
  const o = asObj(raw, "StreamEnvelope");
  const streamOutputKey = asStr(o.streamOutputKey, "streamOutputKey");
  const streamEpoch = asInt(o.streamEpoch, "streamEpoch");
  switch (o.envelopeType) {
    case "data":
      return {
        streamOutputKey,
        streamEpoch,
        envelopeType: "data",
        outputId: asStr(o.outputId, "outputId"),
        payload: decodeSignalFrame(o.payload),
      };
    case "status":
      return {
        streamOutputKey,
        streamEpoch,
        envelopeType: "status",
        outputId: asStr(o.outputId, "outputId"),
        scope: asEnum(
          o.scope,
          ["upstream_stream", "subscriber_ws"] as const,
          "scope",
        ),
        slotState: asEnum(
          o.slotState,
          ["warming_up", "gapped", "ended", "paused", "error"] as const,
          "slotState",
        ),
        reason: asStr(o.reason, "reason"),
        processorDropCount: asInt(
          o.processorDropCount ?? 0,
          "processorDropCount",
        ),
        subscriberDropCount: asInt(
          o.subscriberDropCount ?? 0,
          "subscriberDropCount",
        ),
        detail: asOptStr(o.detail, "detail"),
      };
    case "reset":
      return {
        streamOutputKey,
        streamEpoch,
        envelopeType: "reset",
        scope: asEnum(
          o.scope,
          ["upstream_stream", "subscriber_ws"] as const,
          "scope",
        ),
        reason: asEnum(o.reason, RESET_REASONS, "reason"),
        loopEpoch:
          o.loopEpoch === null || o.loopEpoch === undefined
            ? null
            : asInt(o.loopEpoch, "loopEpoch"),
        playbackPositionSec: asOptFinite(
          o.playbackPositionSec,
          "playbackPositionSec",
        ),
        subscriberDropCount: asInt(
          o.subscriberDropCount ?? 0,
          "subscriberDropCount",
        ),
      };
    case "end":
      return {
        streamOutputKey,
        streamEpoch,
        envelopeType: "end",
        reason: asEnum(
          o.reason,
          ["capture_eof", "live_session_ended", "transform_closed"] as const,
          "reason",
        ),
        finalSequence:
          o.finalSequence === null || o.finalSequence === undefined
            ? null
            : asInt(o.finalSequence, "finalSequence"),
      };
    default:
      throw new Error(`Unknown StreamEnvelope type: ${String(o.envelopeType)}`);
  }
}
