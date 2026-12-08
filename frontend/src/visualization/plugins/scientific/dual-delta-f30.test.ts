// @vitest-environment jsdom
/**
 * Cycle 022 / F30 behavioral tests:
 * - signed_spectral_delta -> 04 Spectrogram with valid `signedScaleMode`
 * - raw-electrode preset adaptation -> truthful `AF8-AF7` derived channel through
 *   real StreamManager into BOTH 02 Butterchurn and 03 Waveform
 * - Plugin 06 `deltaPMax` spectral bar scaling
 * - 04 Spectrogram Canvas2D fallback scaling on non-default 640x256 canvas
 */

import { describe, expect, it, vi } from "vitest";
import type {
  DataIngestEvent,
  SignedSpectralDeltaFrame,
  StreamEnvelope,
  TimeSeriesFrame,
  UserSlotBinding,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../../contracts";
import {
  adaptProjectionToOutputChannels,
  resolveDerivedBinding,
} from "../../components/pane-binding-helpers";
import { StreamManager } from "../../stream-manager";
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

function makeResidualFrame(values: readonly number[]): TimeSeriesFrame {
  return {
    schemaVersion: 1,
    kind: "time_series",
    domain: "waveform_residual",
    streamEpoch: 0,
    provenance: {
      streamOutputKey: "tx:dual-1",
      producerId: "dual_delta",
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
        channelId: "AF8-AF7",
        label: "AF8-AF7",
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

function makeSignedDeltaFrame(): SignedSpectralDeltaFrame {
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
    alignmentMode: "shared_clock",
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

describe("F30 cross-pane reuse through StreamManager", () => {
  it("renders signed_spectral_delta in 04 Spectrogram with valid signedScaleMode (linear_signed vs symlog) and zero NaN", async () => {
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
    for (const signedScaleMode of ["linear_signed", "symlog"] as const) {
      const cfg = spectrogramPlugin.validateConfig({ signedScaleMode });
      expect(cfg.signedScaleMode).toBe(signedScaleMode);
      const specInst = spectrogramPlugin.createInstance({
        paneId: `spec-${signedScaleMode}`,
        initialConfig: cfg,
      });
      await specInst.mount(container, new AbortController().signal);
      specInst.ingest({
        deliverySlotId: "spectrum",
        streamOutputKey: "tx:dual-1",
        streamEpoch: 0,
        paneBindingRevision: 1,
        slotState: "ready",
        frame: makeSignedDeltaFrame(),
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      });
      specInst.render(makeTick(16, true));
      expect(container.textContent).toContain(`Signed (${signedScaleMode})`);
      expect(container.textContent).toContain("State: ready/valid");
      expect(container.textContent).not.toContain("NaN");
      specInst.dispose();
    }
  });

  it("adapts raw-electrode presets to AF8-AF7 and delivers residual through StreamManager to 02 Butterchurn & 03 Waveform", () => {
    const inventory: VisualizationSourcesInventory = {
      live: null,
      captures: [],
      playback_groups: [],
      active_outputs: [
        {
          stream_output_key: "tx:dual-1",
          resource_kind: "transform",
          label: "Dual Delta",
          output_ids: {
            waveform_residual: "time_series",
            signed_spectral_delta: "signed_spectral_delta",
            relational_metrics: "relational_metrics",
          },
          units_by_output: {
            waveform_residual: "uV",
            signed_spectral_delta: "signed_uV^2/Hz",
            relational_metrics: "dimensionless",
          },
          channels: ["AF8-AF7"],
          capture_id: null,
          transform_id: "dual_delta",
          transform_version: "1.0.0",
        },
      ],
    };
    expect(
      adaptProjectionToOutputChannels(
        { channels: ["AF7"], aggregationKind: "single_channel" },
        inventory.active_outputs[0].channels,
      ),
    ).toEqual({ channels: ["AF8-AF7"], aggregationKind: "single_channel" });

    const resolved = resolveDerivedBinding(
      "derived:tx:dual-1|waveform_residual",
      "left",
      inventory,
      { channels: ["AF7"], aggregationKind: "single_channel" },
    );
    expect(resolved?.projection.channels).toEqual(["AF8-AF7"]);

    const bcReqs = butterchurnPlugin.resolveSubscriptions(
      { left: resolved, right: null },
      butterchurnPlugin.defaultConfig(),
    );
    const wfReqs = waveformPlugin.resolveSubscriptions(
      { signal: resolved ? { ...resolved, slotId: "signal" } : null },
      waveformPlugin.defaultConfig(),
    );
    expect(bcReqs.every((r) => r.mode === "direct")).toBe(true);
    expect(wfReqs[0].mode).toBe("direct");

    const handlers = new Map<string, (env: StreamEnvelope) => void>();
    const fakeApi = {
      subscribeStream: (
        _streamOutputKey: string,
        _leaseId: string,
        _outputs: readonly string[],
        cbs: { onEnvelope: (env: StreamEnvelope) => void },
      ) => {
        const key = String(handlers.size);
        handlers.set(key, cbs.onEnvelope);
        return () => handlers.delete(key);
      },
    } as unknown as VisualizationApi;

    const received: DataIngestEvent[] = [];
    const manager = new StreamManager(fakeApi, {
      onIngest: (ev) => received.push(ev),
      onReset: () => undefined,
    });
    manager.attachSlot({
      deliverySlotId: "left",
      streamOutputKey: "tx:dual-1",
      leaseId: "lease-bc",
      outputId: "waveform_residual",
      initialStreamEpoch: 0,
      paneBindingRevision: 1,
      clientProjection:
        bcReqs[0].mode === "direct" ? bcReqs[0].projection : null,
    });
    manager.attachSlot({
      deliverySlotId: "signal",
      streamOutputKey: "tx:dual-1",
      leaseId: "lease-wf",
      outputId: "waveform_residual",
      initialStreamEpoch: 0,
      paneBindingRevision: 1,
      clientProjection:
        wfReqs[0].mode === "direct" ? wfReqs[0].projection : null,
    });

    const residualFrame = makeResidualFrame([-15, 22, -8, 12]);
    for (const onEnv of handlers.values()) {
      onEnv({
        envelopeType: "data",
        streamOutputKey: "tx:dual-1",
        outputId: "waveform_residual",
        streamEpoch: 0,
        payload: residualFrame,
      });
    }
    expect(received).toHaveLength(2);
    const deliveredChannels = received.map((ev) => {
      expect(ev.error).toBeNull();
      expect(ev.slotState).toBe("ready");
      return ev.frame?.kind === "time_series"
        ? ev.frame.channels[0].channelId
        : null;
    });
    expect(deliveredChannels).toEqual(["AF8-AF7", "AF8-AF7"]);
    manager.dispose();
  });
});

describe("F30 deltaPMax spectral scaling and Spectrogram Canvas2D fallback scaling", () => {
  it("scales Plugin 06 spectral delta bars with deltaPMax and fills full 640x256 canvas in 04 Spectrogram Canvas2D fallback", async () => {
    const fillRectCalls: [number, number, number, number][] = [];
    const drawImageCalls: number[][] = [];
    const stub2d = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      imageSmoothingEnabled: true,
      fillRect: (x: number, y: number, w: number, h: number) => {
        fillRectCalls.push([x, y, w, h]);
      },
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      stroke: () => undefined,
      createImageData: (w: number, h: number) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4),
      }),
      putImageData: () => undefined,
      drawImage: (...args: unknown[]) => {
        drawImageCalls.push(args.slice(1).map(Number));
      },
    } as unknown as CanvasRenderingContext2D;

    const ctxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockImplementation((kind: string) => (kind === "2d" ? stub2d : null));
    try {
      const deltaBox = document.createElement("div");
      const deltaInst = dualDeltaPlugin.createInstance({
        paneId: "p-scale",
        initialConfig: dualDeltaPlugin.validateConfig({ deltaPMax: 20 }),
      });
      await deltaInst.mount(deltaBox, new AbortController().signal);
      deltaInst.ingest({
        deliverySlotId: "spectralDelta",
        streamOutputKey: "tx:dual-1",
        streamEpoch: 0,
        paneBindingRevision: 1,
        slotState: "ready",
        frame: makeSignedDeltaFrame(),
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      });
      fillRectCalls.length = 0;
      deltaInst.render(makeTick(16, true));
      const smallRangeBars = fillRectCalls
        .filter(([, , w]) => w < 100)
        .map(([, , , h]) => h);

      fillRectCalls.length = 0;
      deltaInst.onConfigChange(
        dualDeltaPlugin.validateConfig({ deltaPMax: 200 }),
      );
      deltaInst.render(makeTick(32, false));
      const largeRangeBars = fillRectCalls
        .filter(([, , w]) => w < 100)
        .map(([, , , h]) => h);
      expect(Math.max(...smallRangeBars)).toBeGreaterThan(
        Math.max(...largeRangeBars),
      );
      deltaInst.dispose();

      const specBox = document.createElement("div");
      const specInst = spectrogramPlugin.createInstance({
        paneId: "p-spec-scale",
        initialConfig: spectrogramPlugin.defaultConfig(),
      });
      await specInst.mount(specBox, new AbortController().signal);
      specInst.resize(640, 256, 1);
      drawImageCalls.length = 0;
      specInst.ingest({
        deliverySlotId: "spectrum",
        streamOutputKey: "tx:dual-1",
        streamEpoch: 0,
        paneBindingRevision: 1,
        slotState: "ready",
        frame: makeSignedDeltaFrame(),
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      });
      specInst.render(makeTick(48, true));
      expect(drawImageCalls).toContainEqual([0, 0, 160, 64, 0, 0, 640, 256]);
      specInst.dispose();
    } finally {
      ctxSpy.mockRestore();
    }
  });
});
