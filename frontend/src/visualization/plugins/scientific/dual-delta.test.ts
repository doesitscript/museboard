// @vitest-environment jsdom
/**
 * Phase 5 frontend unit tests: Plugin 06 (`scientific-dual-delta`) + cross-pane
 * reuse (`signed_spectral_delta` -> 04 Spectrogram with diverging scales & zero
 * NaN on negative values; `waveform_residual` -> 02 Butterchurn & 03 Waveform).
 */

import { describe, expect, it } from "vitest";
import type {
  DataIngestEvent,
  RelationalMetricsFrame,
  SignedSpectralDeltaFrame,
  TimeSeriesFrame,
  UserSlotBinding,
} from "../../contracts";
import { ensureBuiltinPluginsRegistered, PHASE5_PLUGIN_IDS } from "../builtin";
import { hasPlugin } from "../../registry";
import { butterchurnPlugin } from "../butterchurn/index";
import { dualDeltaPlugin } from "./dual-delta";
import { spectrogramPlugin } from "./spectrogram";
import { waveformPlugin } from "./waveform";

function makeTick(nowMs: number, hasNew = true) {
  return {
    paneBindingRevision: 1,
    clockOwnerSlotId: "traceA",
    hostTimestampMs: nowMs,
    hostDeltaSec: 0.016,
    recordingDeltaSinceLastRenderSec: hasNew ? 0.016 : 0,
    hasNewDataSinceLastRender: hasNew,
    isStaleInput: false,
    staleDurationSec: 0,
    paused: false,
    slotEpochs: {},
  };
}

function makeTsFrame(
  domain: "raw_signal" | "waveform_residual",
  values: readonly number[],
): TimeSeriesFrame {
  return {
    schemaVersion: 1,
    kind: "time_series",
    domain,
    streamEpoch: 0,
    provenance: {
      streamOutputKey: domain === "raw_signal" ? "replay:a" : "tx:dual-1",
      producerId: domain === "raw_signal" ? "capture_replay" : "dual_delta",
      producerVersion: "1.0.0",
      captureId: "cap-1",
      inputOutputKeys: [],
      paramsHash: "h",
    },
    sampleRateHz: 256,
    timestampSource: "sample-relative",
    elapsedOrigin: "capture_start",
    replay: null,
    discontinuityBeforeFirstSample: "none",
    gapDurationBeforeFirstSampleSec: 0,
    vizTransportDropCountBeforeBatch: 0,
    channels: [
      {
        channelId: "AF7",
        label: "AF7",
        units: "uV",
        aggregationKind: "single_channel",
      },
    ],
    sampleSequences: values.map((_, i) => i),
    sampleTimestampsUs: values.map((_, i) => i * 3906),
    elapsedSecs: values.map((_, i) => i / 256),
    samples: values.map((v) => [v]),
  };
}

function makeSignedDeltaFrame(
  alignmentMode:
    "shared_clock" | "linked_playback_offset" | "independent_streams",
): SignedSpectralDeltaFrame {
  const win = {
    startSequence: 0,
    endSequence: 255,
    startSampleTimestampUs: 0,
    endSampleTimestampUs: 996094,
    timestampSource: "sample-relative" as const,
    centerElapsedSec: 0.5,
    elapsedOrigin: "capture_start" as const,
    windowSampleCount: 256,
    replay: null,
  };
  return {
    schemaVersion: 1,
    kind: "signed_spectral_delta",
    streamEpoch: 0,
    inputWindowA: win,
    inputWindowB: win,
    baselinePolicy: "paired_window",
    provenance: {
      streamOutputKey: "tx:dual-1",
      producerId: "dual_delta",
      producerVersion: "1.0.0",
      inputOutputKeys: ["replay:a", "replay:b"],
      paramsHash: "h",
    },
    labelA: "AF7",
    labelB: "AF8",
    alignmentMode,
    syncOffsetUs: 0,
    status: "valid",
    units: "signed_uV^2/Hz",
    frequenciesHz: [1, 4, 8, 10, 20, 40],
    psdDeltaUv2PerHz: [-12.5, -4.0, 0.0, 18.2, -3.1, 2.5],
    bandDeltaUv2: {
      delta: -4.2,
      theta: -1.1,
      alpha: 9.5,
      beta: -2.0,
      gamma: 1.2,
    },
    bandLog2Ratio: {
      delta: -0.5,
      theta: -0.2,
      alpha: 1.1,
      beta: -0.3,
      gamma: 0.4,
    },
    bandLog2Status: {
      delta: "valid",
      theta: "valid",
      alpha: "valid",
      beta: "valid",
      gamma: "valid",
    },
    deltaCentroidHz: 1.2,
    deltaEntropy: -0.05,
  };
}

function makeRelationalFrame(
  alignmentMode:
    "shared_clock" | "linked_playback_offset" | "independent_streams",
): RelationalMetricsFrame {
  const win = {
    startSequence: 0,
    endSequence: 255,
    startSampleTimestampUs: 0,
    endSampleTimestampUs: 996094,
    timestampSource: "sample-relative" as const,
    centerElapsedSec: 0.5,
    elapsedOrigin: "capture_start" as const,
    windowSampleCount: 256,
    replay: null,
  };
  const shared = alignmentMode === "shared_clock";
  return {
    schemaVersion: 1,
    kind: "relational_metrics",
    streamEpoch: 0,
    inputWindowA: win,
    inputWindowB: win,
    provenance: {
      streamOutputKey: "tx:dual-1",
      producerId: "dual_delta",
      producerVersion: "1.0.0",
      inputOutputKeys: ["replay:a", "replay:b"],
      paramsHash: "h",
    },
    labelA: "AF7",
    labelB: "AF8",
    alignmentMode,
    syncOffsetUs: 0,
    appliedSampleLag: 0,
    subSampleResidualUs: 0,
    windowSamples: 256,
    pearsonR: alignmentMode === "independent_streams" ? null : 0.85,
    pearsonStatus:
      alignmentMode === "independent_streams"
        ? "blocked_independent_streams"
        : "valid",
    coherenceFrequenciesHz: shared ? [10, 20] : null,
    coherence: shared ? [0.92, 0.41] : null,
    coherenceStatus: shared ? "valid" : "blocked_independent_clocks",
    phaseDiffRad: shared ? 0.78 : null,
    phaseStatus: shared ? "valid" : "blocked_independent_clocks",
  };
}

describe("Phase 5: Plugin 06 (scientific-dual-delta) & cross-pane reuse", () => {
  it("registers all 6 first-pass plugins and resolves all 5 Dual Delta deliverySlots", () => {
    ensureBuiltinPluginsRegistered();
    for (const id of PHASE5_PLUGIN_IDS) {
      expect(hasPlugin(id)).toBe(true);
    }
    expect(dualDeltaPlugin.capabilities.gpuContextsRequired).toBe(0);
    expect(dualDeltaPlugin.deliverySlots.map((s) => s.deliverySlotId)).toEqual([
      "traceA",
      "traceB",
      "residual",
      "spectralDelta",
      "relational",
    ]);

    const bindingA: UserSlotBinding = {
      slotId: "slotA",
      sourceLabel: "Capture A",
      streamOutputKey: "replay:a",
      outputId: "raw",
      payloadKind: "time_series",
      units: "uV",
      projection: { channels: ["AF7"], aggregationKind: "single_channel" },
    };
    const bindingB: UserSlotBinding = {
      slotId: "slotB",
      sourceLabel: "Capture B",
      streamOutputKey: "replay:b",
      outputId: "raw",
      payloadKind: "time_series",
      units: "uV",
      projection: { channels: ["AF8"], aggregationKind: "single_channel" },
    };

    const reqs = dualDeltaPlugin.resolveSubscriptions(
      { slotA: bindingA, slotB: bindingB },
      dualDeltaPlugin.validateConfig({
        baselinePolicy: "fixed_range_mean",
        correlationWindowSec: "2",
        syncOffsetUs: 500000,
      }),
    );
    expect(reqs).toHaveLength(5);
    expect(reqs.slice(0, 2).map((r) => r.mode)).toEqual(["direct", "direct"]);
    expect(reqs.slice(2)).toMatchObject([
      {
        mode: "transform",
        subscriptionKey: "tx:dual_delta",
        transformId: "dual_delta",
        deliverySlotId: "residual",
        outputId: "waveform_residual",
        params: {
          sync_offset_us: 500000,
          baseline_policy: "fixed_range_mean",
          correlation_window_samples: 512,
        },
      },
      {
        mode: "transform",
        subscriptionKey: "tx:dual_delta",
        deliverySlotId: "spectralDelta",
        outputId: "signed_spectral_delta",
      },
      {
        mode: "transform",
        subscriptionKey: "tx:dual_delta",
        deliverySlotId: "relational",
        outputId: "relational_metrics",
      },
    ]);
  });

  it("renders all 5 delivery slots, surfaces clock-gate caveats, and cleans up on dispose", async () => {
    const container = document.createElement("div");
    const inst = dualDeltaPlugin.createInstance({
      paneId: "p-delta",
      initialConfig: dualDeltaPlugin.defaultConfig(),
    });
    await inst.mount(container, new AbortController().signal);

    const push = (slot: string, frame: DataIngestEvent["frame"]) => {
      inst.ingest({
        deliverySlotId: slot,
        streamOutputKey: "tx:dual-1",
        streamEpoch: 0,
        paneBindingRevision: 1,
        slotState: "ready",
        frame,
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      });
    };

    push("traceA", makeTsFrame("raw_signal", [10, 20, -10]));
    push("traceB", makeTsFrame("raw_signal", [-10, -20, 10]));
    push("residual", makeTsFrame("waveform_residual", [-20, -40, 20]));
    push("spectralDelta", makeSignedDeltaFrame("linked_playback_offset"));
    push("relational", makeRelationalFrame("linked_playback_offset"));
    inst.render(makeTick(16, true));

    const specText =
      container.querySelector('[data-testid="dual-delta-spectral-summary"]')
        ?.textContent ?? "";
    const relText =
      container.querySelector('[data-testid="dual-delta-relational-summary"]')
        ?.textContent ?? "";
    expect(specText).toContain("alpha: +9.50");
    expect(relText).toContain("blocked_independent_clocks");

    const caveats = inst
      .describeMapping()
      .filter((e) => e.severity === "caveat")
      .map((e) => e.line);
    expect(caveats.some((c) => c.includes("not shared_clock"))).toBe(true);

    inst.onConfigChange(
      dualDeltaPlugin.validateConfig({ spectralView: "log2_ratio" }),
    );
    inst.onVisibilityChange(true);
    inst.render(makeTick(32, false));
    expect(
      container.querySelector('[data-testid="dual-delta-spectral-summary"]')
        ?.textContent ?? "",
    ).toContain("log2");

    inst.reset({
      scope: {
        kind: "stream",
        deliverySlotId: "spectralDelta",
        streamOutputKey: "tx:dual-1",
        streamEpoch: 1,
      },
      reason: "seek",
      loopEpoch: 0,
      playbackPositionSec: 0,
    });
    inst.resize(400, 240, 1);
    inst.dispose();
    expect(
      container.querySelector('[data-testid="plugin-scientific-dual-delta"]'),
    ).toBeNull();
  });
});

describe("Phase 5: cross-pane reuse of dual_delta outputs", () => {
  it("supports signed_spectral_delta -> 04 Spectrogram (zero NaN) and waveform_residual -> 02 Butterchurn / 03 Waveform", async () => {
    // 1) signed_spectral_delta -> 04 Spectrogram (direct bind, no extra Welch, negative values safe)
    const deltaBinding: UserSlotBinding = {
      slotId: "signal",
      sourceLabel: "Dual Delta Spectral",
      streamOutputKey: "tx:dual-1",
      outputId: "signed_spectral_delta",
      payloadKind: "signed_spectral_delta",
      units: "signed_uV^2/Hz",
      projection: {
        channels: "ALL",
        aggregationKind: "multi_channel_independent",
      },
    };
    const specReqs = spectrogramPlugin.resolveSubscriptions(
      { signal: deltaBinding },
      spectrogramPlugin.defaultConfig(),
    );
    expect(specReqs).toHaveLength(1);
    expect(specReqs[0].mode).toBe("direct");

    const container = document.createElement("div");
    for (const signedScale of ["linear_signed", "clamped_symlog"] as const) {
      const specInst = spectrogramPlugin.createInstance({
        paneId: `spec-${signedScale}`,
        initialConfig: spectrogramPlugin.validateConfig({ signedScale }),
      });
      await specInst.mount(container, new AbortController().signal);
      specInst.ingest({
        deliverySlotId: "spectrum",
        streamOutputKey: "tx:dual-1",
        streamEpoch: 0,
        paneBindingRevision: 1,
        slotState: "ready",
        frame: makeSignedDeltaFrame("shared_clock"),
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      });
      specInst.render(makeTick(16, true));
      expect(container.textContent).not.toContain("NaN");
      specInst.dispose();
    }

    // 2) waveform_residual -> 02 Butterchurn & 03 Waveform
    const residualBinding: UserSlotBinding = {
      slotId: "left",
      sourceLabel: "Dual Delta Residual",
      streamOutputKey: "tx:dual-1",
      outputId: "waveform_residual",
      payloadKind: "time_series",
      units: "uV",
      projection: { channels: ["AF7"], aggregationKind: "single_channel" },
    };
    const bcReqs = butterchurnPlugin.resolveSubscriptions(
      { left: residualBinding, right: null },
      butterchurnPlugin.defaultConfig(),
    );
    expect(bcReqs).toHaveLength(2);
    expect(bcReqs.every((r) => r.mode === "direct")).toBe(true);

    const wfReqs = waveformPlugin.resolveSubscriptions(
      { signal: { ...residualBinding, slotId: "signal" } },
      waveformPlugin.defaultConfig(),
    );
    expect(wfReqs).toHaveLength(1);
    expect(wfReqs[0].mode).toBe("direct");
  });
});
