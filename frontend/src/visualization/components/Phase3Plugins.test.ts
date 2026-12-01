// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { PsdSpectrumFrame, SignedSpectralDeltaFrame } from "../contracts";
import { rawStreamPlugin } from "../plugins/raw-stream/index";
import { psdBandsPlugin } from "../plugins/scientific/psd-bands";
import { spectrogramPlugin } from "../plugins/scientific/spectrogram";
import { waveformPlugin } from "../plugins/scientific/waveform";
import { makeRawFrame } from "../stream-playback-markers.test";

function makeSamplePsdFrame(): PsdSpectrumFrame {
  return {
    schemaVersion: 1,
    kind: "psd_spectrum",
    inputDomain: "raw_signal",
    streamEpoch: 0,
    window: {
      startSequence: 0,
      endSequence: 255,
      startSampleTimestampUs: 0,
      endSampleTimestampUs: 1000000,
      timestampSource: "sample-relative",
      centerElapsedSec: 0.5,
      elapsedOrigin: "live_session_start",
      windowSampleCount: 256,
      replay: null,
    },
    provenance: {
      streamOutputKey: "xform:welch",
      producerId: "welch_psd",
      producerVersion: "1.0.0",
      inputOutputKeys: ["live:1"],
      paramsHash: "h1",
    },
    sampleRateHz: 256,
    windowSamples: 256,
    hopSamples: 32,
    windowFn: "hann_periodic",
    detrend: "constant",
    scaling: "density",
    units: "uV^2/Hz",
    frequenciesHz: [1, 10, 20],
    channels: [
      {
        channelId: "ALL",
        aggregationKind: "post_fft_power_mean",
        status: "valid",
        psdUv2PerHz: [0.5, 12.0, 1.5],
        bandsUv2: { delta: 1, theta: 2, alpha: 10, beta: 3, gamma: 1 },
        bandsRelative: {
          delta: 0.06,
          theta: 0.12,
          alpha: 0.58,
          beta: 0.18,
          gamma: 0.06,
        },
        centroidHz: 10.4,
        spectralEntropy: 0.51,
        dominantHz: 10.0,
      },
    ],
  };
}

describe("Phase 3 visualization plugins (01, 03, 04, 05)", () => {
  it("mounts Raw Stream (01) and Waveform (03) with calibrated readouts and caveats", async () => {
    const container = document.createElement("div");
    const rawInst = rawStreamPlugin.createInstance({
      paneId: "p1",
      initialConfig: rawStreamPlugin.defaultConfig(),
    });
    await rawInst.mount(container, new AbortController().signal);
    rawInst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "primary",
      streamOutputKey: "live:1",
      streamEpoch: 0,
      slotState: "ready",
      frame: makeRawFrame("live:1", 0, [10, 20, 30, 40]),
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    rawInst.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "primary",
      hostTimestampMs: 16,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0.016,
      hasNewDataSinceLastRender: true,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { primary: 0 },
    });
    expect(container.textContent).toContain("TP9");
    expect(
      rawInst.describeMapping().some((m) => m.line.includes("(N14)")),
    ).toBe(true);
    expect(
      rawInst.describeMapping().some((m) => m.line.includes("(N17)")),
    ).toBe(true);
    rawInst.dispose();

    const wfInst = waveformPlugin.createInstance({
      paneId: "p3",
      initialConfig: waveformPlugin.defaultConfig(),
    });
    await wfInst.mount(container, new AbortController().signal);
    wfInst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "primary",
      streamOutputKey: "live:1",
      streamEpoch: 0,
      slotState: "ready",
      frame: makeRawFrame("live:1", 0, [10, -25, 300, 40]),
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    wfInst.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "primary",
      hostTimestampMs: 16,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0.016,
      hasNewDataSinceLastRender: true,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { primary: 0 },
    });
    expect(container.textContent).toContain("±200 µV");
    wfInst.dispose();
  });
});

describe("Phase 3 spectral plugins (04 Spectrogram and 05 PSD 5-Band)", () => {
  it("mounts Spectrogram (04) and PSD 5-Band (05), shares Welch subscriptions, and discloses spectral_power_mean", async () => {
    const container = document.createElement("div");
    const psdFrame = makeSamplePsdFrame();
    const deltaFrame: SignedSpectralDeltaFrame = {
      schemaVersion: 1,
      kind: "signed_spectral_delta",
      streamEpoch: 0,
      inputWindowA: psdFrame.window,
      inputWindowB: psdFrame.window,
      baselinePolicy: "fixed_range_mean",
      provenance: psdFrame.provenance,
      labelA: "Live",
      labelB: "Rest",
      alignmentMode: "linked_playback_offset",
      syncOffsetUs: 0,
      status: "valid",
      units: "signed_uV^2/Hz",
      frequenciesHz: [1, 10, 20],
      psdDeltaUv2PerHz: [-2.0, 8.5, -0.5],
      bandDeltaUv2: { alpha: 6.2 },
      bandLog2Ratio: { alpha: 1.4 },
      bandLog2Status: { alpha: "valid" },
      deltaCentroidHz: 0.6,
      deltaEntropy: -0.1,
    };

    const specInst = spectrogramPlugin.createInstance({
      paneId: "p4",
      initialConfig: spectrogramPlugin.defaultConfig(),
    });
    await specInst.mount(container, new AbortController().signal);
    specInst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "spectrum",
      streamOutputKey: "xform:welch",
      streamEpoch: 0,
      slotState: "ready",
      frame: psdFrame,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    expect(
      specInst
        .describeMapping()
        .some((m) => m.line.includes("spectral_power_mean")),
    ).toBe(true);
    specInst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "spectrum",
      streamOutputKey: "xform:delta",
      streamEpoch: 0,
      slotState: "ready",
      frame: deltaFrame,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    specInst.dispose();

    const psdInst = psdBandsPlugin.createInstance({
      paneId: "p5",
      initialConfig: psdBandsPlugin.defaultConfig(),
    });
    await psdInst.mount(container, new AbortController().signal);
    psdInst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "spectrum",
      streamOutputKey: "xform:welch",
      streamEpoch: 0,
      slotState: "ready",
      frame: psdFrame,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    psdInst.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "spectrum",
      hostTimestampMs: 16,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0.016,
      hasNewDataSinceLastRender: true,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { spectrum: 0 },
    });
    expect(container.textContent).toContain("Delta (0.5–4 Hz)");
    expect(container.textContent).toContain("Alpha (8–13 Hz)");
    expect(container.textContent).toContain("Gamma (30–100 Hz)");
    psdInst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "spectrum",
      streamOutputKey: "xform:delta",
      streamEpoch: 0,
      slotState: "ready",
      frame: deltaFrame,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    psdInst.render({
      paneBindingRevision: 1,
      clockOwnerSlotId: "spectrum",
      hostTimestampMs: 32,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0.016,
      hasNewDataSinceLastRender: true,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { spectrum: 0 },
    });
    // SignedSpectralDeltaFrame is PSD_B - PSD_A ("Rest − Live").
    expect(container.textContent).toContain("Rest − Live");
    expect(
      psdInst
        .describeMapping()
        .some((m) => m.line.includes("spectral_power_mean")),
    ).toBe(true);
    psdInst.dispose();

    const sharedBinding = {
      signal: {
        slotId: "signal",
        streamOutputKey: "live:1",
        outputId: "raw",
        payloadKind: "time_series" as const,
        units: "uV",
        projection: {
          channels: ["AF7"] as const,
          aggregationKind: "single_channel" as const,
        },
      },
    };
    expect(
      spectrogramPlugin.resolveSubscriptions(
        sharedBinding,
        spectrogramPlugin.defaultConfig(),
      ),
    ).toEqual(
      psdBandsPlugin.resolveSubscriptions(
        sharedBinding,
        psdBandsPlugin.defaultConfig(),
      ),
    );
  });
});
