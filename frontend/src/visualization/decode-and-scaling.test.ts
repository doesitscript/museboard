import { describe, expect, it } from "vitest";
import {
  decodeExperimentRecord,
  decodeExperimentSummary,
  decodeSignalFrame,
  decodeStreamEnvelope,
} from "./decode";
import {
  projectTimeSeriesFrame,
  quantizeToUint8,
  scaleLinearUv,
  scaleNonnegPsd,
  scaleSignedDelta,
} from "./math/scaling";
import type { TimeSeriesFrame } from "./contracts";

function makeProvenance(key = "live:run-1") {
  return {
    streamOutputKey: key,
    producerId: "muse_live",
    producerVersion: "1.0.0",
    sourceRunId: "run-1",
    captureId: null,
    inputOutputKeys: [],
    paramsHash: "abc123",
  };
}

function makeWindow() {
  return {
    startSequence: 0,
    endSequence: 255,
    startSampleTimestampUs: 1000,
    endSampleTimestampUs: 1000000,
    timestampSource: "sample-relative",
    centerElapsedSec: 0.5,
    elapsedOrigin: "live_session_start",
    windowSampleCount: 256,
    replay: null,
  };
}

function makeTimeSeries(samples: number[][]): Record<string, unknown> {
  return {
    schemaVersion: 1,
    kind: "time_series",
    domain: "raw_signal",
    streamEpoch: 0,
    provenance: makeProvenance(),
    sampleRateHz: 256,
    timestampSource: "sample-relative",
    elapsedOrigin: "live_session_start",
    replay: null,
    discontinuityBeforeFirstSample: "none",
    gapDurationBeforeFirstSampleSec: 0,
    vizTransportDropCountBeforeBatch: 0,
    channels: [
      {
        channelId: "TP9",
        label: "TP9",
        units: "uV",
        aggregationKind: "multi_channel_independent",
      },
      {
        channelId: "AF7",
        label: "AF7",
        units: "uV",
        aggregationKind: "multi_channel_independent",
      },
      {
        channelId: "AF8",
        label: "AF8",
        units: "uV",
        aggregationKind: "multi_channel_independent",
      },
      {
        channelId: "TP10",
        label: "TP10",
        units: "uV",
        aggregationKind: "multi_channel_independent",
      },
    ],
    sampleSequences: samples.map((_, idx) => idx),
    sampleTimestampsUs: samples.map((_, idx) => idx * 3906),
    elapsedSecs: samples.map((_, idx) => idx / 256),
    samples,
  };
}

describe("decodeSignalFrame and decodeStreamEnvelope", () => {
  it("decodes all four TypedSignalFrame kinds and StreamEnvelope types", () => {
    const ts = decodeSignalFrame({
      ...makeTimeSeries([[1, 2, 3, 4]]),
      domain: "waveform_residual",
      residualMeta: {
        alignmentMode: "linked_playback_offset",
        syncOffsetUs: -5000,
        appliedSampleLag: -1,
        subSampleResidualUs: 1093.75,
      },
    });
    expect(ts.kind).toBe("time_series");
    expect(
      ts.kind === "time_series" ? ts.residualMeta?.appliedSampleLag : null,
    ).toBe(-1);

    const psd = decodeSignalFrame({
      schemaVersion: 1,
      kind: "psd_spectrum",
      inputDomain: "raw_signal",
      streamEpoch: 1,
      window: makeWindow(),
      provenance: makeProvenance("xform:welch-1"),
      sampleRateHz: 256,
      windowSamples: 256,
      hopSamples: 32,
      windowFn: "hann_periodic",
      detrend: "constant",
      scaling: "density",
      units: "uV^2/Hz",
      frequenciesHz: [0, 1, 2],
      channels: [
        {
          channelId: "AF7",
          aggregationKind: "single_channel",
          status: "valid",
          psdUv2PerHz: [0.1, 2.5, 0.3],
          bandsUv2: { delta: 1, theta: 2, alpha: 3, beta: 4, gamma: 5 },
          bandsRelative: {
            delta: 0.1,
            theta: 0.2,
            alpha: 0.3,
            beta: 0.2,
            gamma: 0.2,
          },
          centroidHz: 10.5,
          spectralEntropy: 0.72,
          dominantHz: 10.0,
        },
      ],
    });
    expect(psd.kind).toBe("psd_spectrum");

    const delta = decodeSignalFrame({
      schemaVersion: 1,
      kind: "signed_spectral_delta",
      streamEpoch: 2,
      inputWindowA: makeWindow(),
      inputWindowB: makeWindow(),
      baselinePolicy: "fixed_range_mean",
      provenance: makeProvenance("xform:delta-1"),
      labelA: "Live AF7",
      labelB: "Baseline AF7",
      alignmentMode: "linked_playback_offset",
      syncOffsetUs: 12000,
      status: "valid",
      units: "signed_uV^2/Hz",
      frequenciesHz: [1, 10],
      psdDeltaUv2PerHz: [-1.5, 4.2],
      bandDeltaUv2: { alpha: 3.1 },
      bandLog2Ratio: { alpha: 1.2 },
      bandLog2Status: { alpha: "valid" },
      deltaCentroidHz: 0.8,
      deltaEntropy: -0.05,
    });
    expect(delta.kind).toBe("signed_spectral_delta");

    const rel = decodeSignalFrame({
      schemaVersion: 1,
      kind: "relational_metrics",
      streamEpoch: 3,
      inputWindowA: makeWindow(),
      inputWindowB: makeWindow(),
      provenance: makeProvenance("xform:delta-1"),
      labelA: "AF7",
      labelB: "AF8",
      alignmentMode: "shared_clock",
      syncOffsetUs: 0,
      appliedSampleLag: 0,
      subSampleResidualUs: 0,
      windowSamples: 256,
      pearsonR: 0.84,
      pearsonStatus: "valid",
      coherenceFrequenciesHz: [10],
      coherence: [0.91],
      coherenceStatus: "valid",
      phaseDiffRad: 0.12,
      phaseStatus: "valid",
    });
    expect(rel.kind).toBe("relational_metrics");

    const dataEnv = decodeStreamEnvelope({
      envelopeType: "data",
      streamOutputKey: "live:run-1",
      streamEpoch: 0,
      outputId: "raw",
      payload: makeTimeSeries([[10, 20, 30, 40]]),
    });
    expect(dataEnv.envelopeType).toBe("data");

    const statusEnv = decodeStreamEnvelope({
      envelopeType: "status",
      streamOutputKey: "xform:w1",
      streamEpoch: 1,
      outputId: "psd",
      scope: "upstream_stream",
      slotState: "warming_up",
      reason: "insufficient_window",
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    expect(statusEnv.envelopeType).toBe("status");

    const resetEnv = decodeStreamEnvelope({
      envelopeType: "reset",
      streamOutputKey: "replay:r1",
      streamEpoch: 3,
      scope: "upstream_stream",
      reason: "seek",
      loopEpoch: 1,
      playbackPositionSec: 4.5,
      subscriberDropCount: 0,
    });
    expect(resetEnv.envelopeType).toBe("reset");

    const endEnv = decodeStreamEnvelope({
      envelopeType: "end",
      streamOutputKey: "replay:r1",
      streamEpoch: 3,
      reason: "capture_eof",
      finalSequence: 1024,
    });
    expect(endEnv.envelopeType).toBe("end");
  });

  it("rejects NaN, Infinity, oversized batches, and malformed shapes", () => {
    expect(() =>
      decodeSignalFrame(makeTimeSeries([[Number.NaN, 1, 2, 3]])),
    ).toThrow(/finite/i);
    expect(() =>
      decodeSignalFrame(makeTimeSeries([[Number.POSITIVE_INFINITY, 1, 2, 3]])),
    ).toThrow(/finite/i);
    const oversized = Array.from({ length: 65 }, () => [1, 2, 3, 4]);
    expect(() => decodeSignalFrame(makeTimeSeries(oversized))).toThrow(/1..64/);
    expect(() =>
      decodeSignalFrame({
        ...makeTimeSeries([[1, 2, 3, 4]]),
        sampleSequences: [0, 1],
      }),
    ).toThrow(/coordinate/);
    expect(() => decodeSignalFrame({ kind: "unknown_kind" })).toThrow(
      /Unknown TypedSignalFrame/,
    );
    expect(() =>
      decodeStreamEnvelope({
        envelopeType: "mystery",
        streamOutputKey: "k",
        streamEpoch: 0,
      }),
    ).toThrow(/Unknown StreamEnvelope/);
  });

  it("decodes experiment summaries and records including unsupported future versions", () => {
    const summary = decodeExperimentSummary({
      id: "exp-1",
      name: "Alpha Check",
      description: "Notes",
      experimentSchemaVersion: 1,
      paneCount: 3,
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
    });
    expect(summary.paneCount).toBe(3);

    const rec = decodeExperimentRecord({
      id: "exp-future",
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
      spec: null,
      rawSpec: { experimentSchemaVersion: 99, name: "Future" },
      missingCaptureIds: ["cap-missing"],
      markerDriftWarnings: [
        {
          logicalSourceId: "src-1",
          captureId: "cap-1",
          markerRangeId: "rng-1",
          savedRevision: 1,
          currentRevision: 2,
        },
      ],
      unsupportedSchemaVersion: true,
    });
    expect(rec.unsupportedSchemaVersion).toBe(true);
    expect(rec.missingCaptureIds).toEqual(["cap-missing"]);
    expect(rec.markerDriftWarnings).toHaveLength(1);
  });
});

describe("deterministic math scaling and channel projection (C2-B, C3-A)", () => {
  it("preserves exact 4x unclipped linear amplitude ratios and clips above scaleUv", () => {
    const small = scaleLinearUv(12.5, 200);
    const large = scaleLinearUv(50, 200);
    expect(small.clipped).toBe(false);
    expect(large.clipped).toBe(false);
    expect(large.value / small.value).toBeCloseTo(4.0, 12);

    const over = scaleLinearUv(350, 200);
    expect(over).toEqual({ value: 1, clipped: true });
    const under = scaleLinearUv(-350, 200);
    expect(under).toEqual({ value: -1, clipped: true });
  });

  it("quantizes fixed uV into [0..255] within <= 0.5 LSB", () => {
    expect(quantizeToUint8(0, 100)).toEqual({ byte: 128, clipped: false });
    for (let uv = -95; uv <= 95; uv += 7.5) {
      const { byte, clipped } = quantizeToUint8(uv, 100);
      expect(clipped).toBe(false);
      const exact = 128 + (uv / 100) * 127;
      expect(Math.abs(byte - exact)).toBeLessThanOrEqual(0.5);
    }
    expect(quantizeToUint8(250, 100)).toEqual({ byte: 255, clipped: true });
    expect(quantizeToUint8(-250, 100)).toEqual({ byte: 0, clipped: true });
  });

  it("scales nonnegative PSD via Linear and calibrated dB floor", () => {
    expect(
      scaleNonnegPsd(5, "linear", { pMax: 10, minDb: -20, maxDb: 20 }),
    ).toEqual({ value: 0.5, clipped: false });
    const zeroDb = scaleNonnegPsd(0, "db", {
      pMax: 10,
      pRef: 1,
      minDb: -120,
      maxDb: 0,
    });
    expect(zeroDb.value).toBeCloseTo(0, 8);
    expect(zeroDb.clipped).toBe(false);
  });

  it("scales signed deltas symmetrically via linear_signed and clamped symlog without NaN", () => {
    const pos = scaleSignedDelta(5, "symlog", {
      deltaPMax: 10,
      symlogS0: 0.1,
    });
    const neg = scaleSignedDelta(-5, "symlog", {
      deltaPMax: 10,
      symlogS0: 0.1,
    });
    expect(pos.clipped).toBe(false);
    expect(neg.value).toBeCloseTo(-pos.value, 12);
    expect(Number.isFinite(neg.value)).toBe(true);

    // Clamped symlog explicitly clips above deltaPMax (C2-B).
    const clippedPos = scaleSignedDelta(50, "symlog", {
      deltaPMax: 10,
      symlogS0: 0.1,
    });
    const clippedNeg = scaleSignedDelta(-50, "symlog", {
      deltaPMax: 10,
      symlogS0: 0.1,
    });
    expect(clippedPos).toEqual({ value: 1, clipped: true });
    expect(clippedNeg).toEqual({ value: -1, clipped: true });

    expect(scaleSignedDelta(-2.5, "linear_signed", { deltaPMax: 10 })).toEqual({
      value: -0.25,
      clipped: false,
    });
  });

  it("projects direct TimeSeriesFrame strictly by exact channelId", () => {
    const frame = decodeSignalFrame(
      makeTimeSeries([
        [10, 20, -20, 40],
        [30, 40, -40, 80],
      ]),
    ) as TimeSeriesFrame;

    const single = projectTimeSeriesFrame(frame, {
      channels: ["AF7"],
      aggregationKind: "single_channel",
    });
    expect(single.channels.map((c) => c.channelId)).toEqual(["AF7"]);
    expect(single.samples).toEqual([[20], [40]]);

    const mix = projectTimeSeriesFrame(frame, {
      channels: ["AF7", "AF8"],
      aggregationKind: "pre_fft_waveform_mean",
    });
    expect(mix.channels[0]?.aggregationKind).toBe("pre_fft_waveform_mean");
    expect(mix.samples).toEqual([[0], [0]]);

    expect(() =>
      projectTimeSeriesFrame(frame, {
        channels: ["NON_EXISTENT"],
        aggregationKind: "single_channel",
      }),
    ).toThrow(/not found/i);
  });
});
