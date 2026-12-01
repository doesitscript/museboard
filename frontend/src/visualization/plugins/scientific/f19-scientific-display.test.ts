// @vitest-environment jsdom
/**
 * F19 regression tests:
 * 1. Absolute band bars use a fixed calibrated range (never silently rescaling
 *    by Math.max of current bands) and disclose clipping; relative mode stays 0-100%.
 * 2. Waveform preserves elapsedSecs[] coordinates so gaps keep their true width
 *    on the time axis and renders positioned point/range marker overlays.
 */
import { describe, expect, it } from "vitest";
import type {
  DataIngestEvent,
  MarkerOverlayItem,
  PsdSpectrumFrame,
  RenderTickState,
  TimeSeriesFrame,
} from "../../contracts";
import { psdBandsPlugin } from "./psd-bands";
import { waveformPlugin } from "./waveform";
import { computeTimeXNormalized } from "./waveform-helpers";

function tick(ms: number): RenderTickState {
  return {
    paneBindingRevision: 1,
    clockOwnerSlotId: "primary",
    hostTimestampMs: ms,
    hostDeltaSec: 0.016,
    recordingDeltaSinceLastRenderSec: 0.016,
    hasNewDataSinceLastRender: true,
    isStaleInput: false,
    staleDurationSec: 0,
    paused: false,
    slotEpochs: {},
  };
}

function makePsdEvent(alphaUv2: number, alphaRel: number): DataIngestEvent {
  const frame: PsdSpectrumFrame = {
    schemaVersion: 1,
    kind: "psd_spectrum",
    inputDomain: "raw_signal",
    streamEpoch: 0,
    window: {
      startSequence: 0,
      endSequence: 255,
      startSampleTimestampUs: 0,
      endSampleTimestampUs: 1_000_000,
      timestampSource: "sample-relative",
      centerElapsedSec: 0.5,
      elapsedOrigin: "capture_start",
      windowSampleCount: 256,
      replay: null,
    },
    provenance: {
      streamOutputKey: "tx:welch-1",
      producerId: "welch_psd",
      producerVersion: "1.0.0",
      sourceRunId: null,
      captureId: "cap-1",
      inputOutputKeys: ["replay:pb-1"],
      paramsHash: "hash",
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
        channelId: "AF7",
        aggregationKind: "single_channel",
        status: "valid",
        psdUv2PerHz: [alphaUv2 / 10, alphaUv2, alphaUv2 / 10],
        bandsUv2: {
          delta: alphaUv2 * 0.2,
          theta: alphaUv2 * 0.3,
          alpha: alphaUv2,
          beta: alphaUv2 * 0.25,
          gamma: alphaUv2 * 0.1,
        },
        bandsRelative: {
          delta: 0.1,
          theta: 0.15,
          alpha: alphaRel,
          beta: 0.15,
          gamma: 0.1,
        },
        centroidHz: 10,
        spectralEntropy: 0.5,
        dominantHz: 10,
      },
    ],
  };
  return {
    paneBindingRevision: 1,
    deliverySlotId: "spectrum",
    streamOutputKey: "tx:welch-1",
    streamEpoch: 0,
    slotState: "ready",
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

describe("F19 scientific display fidelity", () => {
  it("keeps absolute band bar heights proportional to fixed calibrated range (16x power -> 16x bar width) and discloses clipping", async () => {
    const host = document.createElement("div");
    const cfg = {
      ...psdBandsPlugin.defaultConfig(),
      bandMode: "absolute",
      absoluteBandMaxUv2: 500,
    };
    const inst = psdBandsPlugin.createInstance({
      paneId: "p-psd",
      initialConfig: cfg,
    });
    await inst.mount(host, new AbortController().signal);

    // 10 uV^2 alpha -> 2.0% of 500 uV^2 fixed scale
    inst.ingest(makePsdEvent(10, 0.5));
    inst.render(tick(16));
    const alphaFillLow =
      host.querySelectorAll<HTMLElement>(".viz-band-fill")[2];
    const widthLow = Number.parseFloat(alphaFillLow.style.width);

    // 16x power (160 uV^2) -> 32.0% of 500 uV^2 fixed scale (exact 16x ratio!)
    inst.ingest(makePsdEvent(160, 0.5));
    inst.render(tick(32));
    const alphaFillHigh =
      host.querySelectorAll<HTMLElement>(".viz-band-fill")[2];
    const widthHigh = Number.parseFloat(alphaFillHigh.style.width);

    expect(widthLow).toBeCloseTo(2.0, 1);
    expect(widthHigh).toBeCloseTo(32.0, 1);
    expect(widthHigh / widthLow).toBeCloseTo(16.0, 1);

    // Above 500 uV^2 clips at 100% with explicit clipped indicator
    inst.ingest(makePsdEvent(800, 0.5));
    inst.render(tick(48));
    const alphaRowClipped =
      host.querySelectorAll<HTMLElement>(".viz-band-row")[2];
    expect(alphaRowClipped.dataset.clipped).toBe("true");
    inst.dispose();
  });

  it("preserves elapsedSecs time coordinates across gaps and renders positioned point/range marker overlays", async () => {
    // Direct coordinate check: a 2s gap in a 5s window [0, 5] places t=1s at 0.2 and t=3s at 0.6
    expect(computeTimeXNormalized(1.0, 0.0, 5.0)).toBeCloseTo(0.2, 5);
    expect(computeTimeXNormalized(3.0, 0.0, 5.0)).toBeCloseTo(0.6, 5);

    const host = document.createElement("div");
    const wfCfg = {
      ...waveformPlugin.defaultConfig(),
      windowSeconds: "5",
      showMarkers: true,
    };
    const inst = waveformPlugin.createInstance({
      paneId: "p-wf",
      initialConfig: wfCfg,
    });
    await inst.mount(host, new AbortController().signal);

    const frameA: TimeSeriesFrame = {
      schemaVersion: 1,
      kind: "time_series",
      domain: "raw_signal",
      streamEpoch: 0,
      provenance: {
        streamOutputKey: "replay:pb-1",
        producerId: "source:capture_replay",
        producerVersion: "1.0.0",
        sourceRunId: null,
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
          channelId: "TP9",
          label: "TP9",
          units: "uV",
          aggregationKind: "single_channel",
        },
      ],
      sampleSequences: [0, 1],
      sampleTimestampsUs: [0, 1_000_000],
      elapsedSecs: [0.0, 1.0],
      samples: [[10], [20]],
    };
    const frameB: TimeSeriesFrame = {
      ...frameA,
      discontinuityBeforeFirstSample: "host_arrival_gap",
      gapDurationBeforeFirstSampleSec: 2.0,
      sampleSequences: [2, 3],
      sampleTimestampsUs: [3_000_000, 5_000_000],
      elapsedSecs: [3.0, 5.0],
      samples: [[15], [25]],
    };

    inst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "primary",
      streamOutputKey: "replay:pb-1",
      streamEpoch: 0,
      slotState: "ready",
      frame: frameA,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    inst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "primary",
      streamOutputKey: "replay:pb-1",
      streamEpoch: 0,
      slotState: "ready",
      frame: frameB,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });

    const markers: MarkerOverlayItem[] = [
      {
        id: "m-pt",
        captureId: "cap-1",
        kind: "point",
        label: "Blink",
        tags: [],
        displayAtSeconds: 2.5,
        originalAtSeconds: 2.5,
        rangeId: null,
        revision: 1,
        isSyncAnchor: false,
      },
      {
        id: "m-rng-start",
        captureId: "cap-1",
        kind: "range_start",
        label: "Eyes Closed",
        tags: [],
        displayAtSeconds: 1.0,
        originalAtSeconds: 1.0,
        rangeId: "m-rng",
        revision: 1,
        isSyncAnchor: false,
      },
      {
        id: "m-rng-end",
        captureId: "cap-1",
        kind: "range_end",
        label: "Eyes Closed",
        tags: [],
        displayAtSeconds: 4.0,
        originalAtSeconds: 4.0,
        rangeId: "m-rng",
        revision: 1,
        isSyncAnchor: false,
      },
    ];
    inst.onMarkersChange?.(markers);
    inst.render(tick(16));

    const overlay = host.querySelector(
      "[data-testid='waveform-marker-overlay']",
    );
    expect(overlay).not.toBeNull();
    const ptEl = overlay?.querySelector<HTMLElement>("[data-marker-id='m-pt']");
    const rngEl = overlay?.querySelector<HTMLElement>(
      "[data-marker-id='m-rng']",
    );
    expect(ptEl).not.toBeNull();
    expect(rngEl).not.toBeNull();
    // Window is [0.0, 5.0]: point at 2.5s -> 50%, range [1.0, 4.0] -> left 20%, width 60%
    expect(Number.parseFloat(ptEl?.style.left ?? "0")).toBeCloseTo(50.0, 1);
    expect(Number.parseFloat(rngEl?.style.left ?? "0")).toBeCloseTo(20.0, 1);
    expect(Number.parseFloat(rngEl?.style.width ?? "0")).toBeCloseTo(60.0, 1);
    inst.dispose();
  });
});
