// @vitest-environment jsdom
/**
 * Deterministic C26-A (nested derived graph reconstruction) & C26-B
 * (Spectrogram 160-column cap frozen negative control vs live frame advance)
 * production-path regressions.
 */

import { describe, expect, it, vi } from "vitest";
import type {
  ActiveOutputInventory,
  DataIngestEvent,
  RenderTickState,
  SignedSpectralDeltaFrame,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import { spectrogramPlugin } from "../plugins/scientific/spectrogram";
import {
  commitProvisionalDerivedLeases,
  createProvisionalDerivedTracker,
  tryAcquirePaneOwnedDerived,
  type OwnedDerivedLease,
} from "./pane-derived-sync";

function makeReplayOut(key: string, captureId: string): ActiveOutputInventory {
  return {
    stream_output_key: key,
    resource_kind: "replay",
    label: `Replay ${captureId}`,
    output_ids: { raw: "time_series" },
    units_by_output: { raw: "uV" },
    channels: ["TP9", "AF7", "AF8", "TP10"],
    capture_id: captureId,
    transform_id: null,
    transform_version: null,
  };
}

function makeNestedInventory(): VisualizationSourcesInventory {
  return {
    live: null,
    captures: [],
    playback_groups: [],
    active_outputs: [
      makeReplayOut("replay:prod-r1", "cap-1"),
      {
        stream_output_key: "tx:inner-orig",
        resource_kind: "transform",
        label: "inner welch_psd",
        output_ids: { psd: "psd_spectrum" },
        units_by_output: { psd: "uV^2/Hz" },
        channels: ["AF7"],
        capture_id: null,
        transform_id: "welch_psd",
        transform_version: "1.0.0",
        transform_params: { window_samples: 256, hop_samples: 64 },
        input_bindings: {
          signal: {
            stream_output_key: "replay:prod-r1",
            output_id: "raw",
            projection: {
              channels: ["AF7"],
              aggregationKind: "single_channel",
            },
          },
        },
      },
      {
        stream_output_key: "tx:outer-orig",
        resource_kind: "transform",
        label: "outer spectral_delta",
        output_ids: { signed_spectral_delta: "signed_spectral_delta" },
        units_by_output: { signed_spectral_delta: "signed_uV^2/Hz" },
        channels: ["AF7"],
        capture_id: null,
        transform_id: "dual_delta",
        transform_version: "1.0.0",
        transform_params: { baseline_policy: "paired_window" },
        input_bindings: {
          slotA: {
            stream_output_key: "tx:inner-orig",
            output_id: "psd",
            projection: {
              channels: ["AF7"],
              aggregationKind: "single_channel",
            },
          },
          slotB: {
            stream_output_key: "tx:inner-orig",
            output_id: "psd",
            projection: {
              channels: ["AF7"],
              aggregationKind: "single_channel",
            },
          },
        },
      },
    ],
  };
}

function makeCapMap(replayKey: string) {
  return new Map([
    [
      "cap-1",
      {
        slotId: "signal",
        sourceLabel: "Capture cap-1",
        streamOutputKey: replayKey,
        outputId: "raw",
        payloadKind: "time_series" as const,
        units: "uV",
        projection: {
          channels: "ALL" as const,
          aggregationKind: "multi_channel_independent" as const,
        },
      },
    ],
  ]);
}

describe("C26-A: nested derived graph reconstruction after producers close", () => {
  it("reuses unchanged nested graph and reconstructs both inner and outer nodes on replacement replay", async () => {
    let txSeq = 0;
    const createTransformInstance = vi
      .fn()
      .mockImplementation((req: { transform_id: string }) => {
        txSeq += 1;
        return Promise.resolve({
          instance_key: `inst-${String(txSeq)}`,
          stream_output_key: `tx:owned-${req.transform_id}-${String(txSeq)}`,
          output_ids: ["psd", "signed_spectral_delta"],
          stream_epoch: 0,
          lease_id: `lease-${String(txSeq)}`,
        });
      });
    const releaseLease = vi.fn().mockResolvedValue(undefined);
    const api = {
      createTransformInstance,
      releaseLease,
    } as unknown as VisualizationApi;

    const derivedOwnedLeasesRef = {
      current: {} as Record<string, OwnedDerivedLease | null>,
    };
    const sourceValue = "derived:tx:outer-orig|signed_spectral_delta";

    const runPass = async (
      inventory: VisualizationSourcesInventory,
      replayKey: string,
    ) => {
      const tracker = createProvisionalDerivedTracker();
      const binding = await tryAcquirePaneOwnedDerived({
        api,
        clientId: "cli-1",
        paneId: "pane-nested",
        slotId: "signal",
        sourceValue,
        channelModeId: "AF7",
        inventory,
        captureBindings: makeCapMap(replayKey),
        derivedOwnedLeasesRef,
        nodeMemo: new Map(),
        provisional: tracker,
        isAlive: () => true,
      });
      await commitProvisionalDerivedLeases(api, derivedOwnedLeasesRef, tracker);
      return binding;
    };

    // Pass 1: Both producers live -> creates inner + outer.
    const b1 = await runPass(makeNestedInventory(), "replay:win-1");
    expect(b1?.streamOutputKey).toBe("tx:owned-dual_delta-2");
    expect(createTransformInstance).toHaveBeenCalledTimes(2);

    // Pass 2: Both original producers vanish; replay unchanged -> 0 creates, 0 releases.
    const invDetached: VisualizationSourcesInventory = {
      live: null,
      captures: [],
      playback_groups: [],
      active_outputs: [makeReplayOut("replay:win-1", "cap-1")],
    };
    const b2 = await runPass(invDetached, "replay:win-1");
    expect(b2?.streamOutputKey).toBe("tx:owned-dual_delta-2");
    expect(createTransformInstance).toHaveBeenCalledTimes(2);
    expect(releaseLease).not.toHaveBeenCalled();

    // Pass 3: Replacement replay `replay:win-2` -> both inner and outer reconstruct & old leases release.
    const b3 = await runPass(invDetached, "replay:win-2");
    expect(b3?.streamOutputKey).toBe("tx:owned-dual_delta-4");
    expect(createTransformInstance).toHaveBeenCalledTimes(4);
    const innerRebuilt = createTransformInstance.mock.calls[2][0] as {
      input_bindings: { signal: { stream_output_key: string } };
    };
    const outerRebuilt = createTransformInstance.mock.calls[3][0] as {
      input_bindings: { slotA: { stream_output_key: string } };
    };
    expect(innerRebuilt.input_bindings.signal.stream_output_key).toBe(
      "replay:win-2",
    );
    expect(outerRebuilt.input_bindings.slotA.stream_output_key).toBe(
      "tx:owned-welch_psd-3",
    );
    expect(releaseLease).toHaveBeenCalledWith("lease-1");
    expect(releaseLease).toHaveBeenCalledWith("lease-2");

    // Final cleanup: zero leases left.
    await commitProvisionalDerivedLeases(
      api,
      derivedOwnedLeasesRef,
      createProvisionalDerivedTracker(),
    );
    expect(releaseLease).toHaveBeenCalledWith("lease-3");
    expect(releaseLease).toHaveBeenCalledWith("lease-4");
    expect(Object.keys(derivedOwnedLeasesRef.current)).toEqual([]);
  });
});

describe("C26-B / F33: Spectrogram monotonic frame counter at 160-column cap", () => {
  it("fails frozen negative control at capacity (160/160) and strictly advances Frames on live delivery", async () => {
    const container = document.createElement("div");
    const inst = spectrogramPlugin.createInstance({
      paneId: "spec-cap-test",
      initialConfig: spectrogramPlugin.defaultConfig(),
    });
    const ac = new AbortController();
    await inst.mount(container, ac.signal);

    const tick: RenderTickState = {
      paneBindingRevision: 1,
      clockOwnerSlotId: "spectrum",
      hostTimestampMs: 0,
      hostDeltaSec: 0.016,
      recordingDeltaSinceLastRenderSec: 0.016,
      hasNewDataSinceLastRender: true,
      isStaleInput: false,
      staleDurationSec: 0,
      paused: false,
      slotEpochs: { spectrum: 0 },
    };

    const makeFrame = (seq: number): DataIngestEvent => {
      const win = {
        startSequence: seq * 64,
        endSequence: seq * 64 + 255,
        startSampleTimestampUs: seq * 250_000,
        endSampleTimestampUs: seq * 250_000 + 1_000_000,
        timestampSource: "sample-relative" as const,
        centerElapsedSec: seq * 0.25 + 0.5,
        elapsedOrigin: "capture_start" as const,
        windowSampleCount: 256,
        replay: null,
      };
      const frame: SignedSpectralDeltaFrame = {
        schemaVersion: 1,
        kind: "signed_spectral_delta",
        streamEpoch: 0,
        inputWindowA: win,
        inputWindowB: win,
        provenance: {
          streamOutputKey: "tx:owned-1",
          producerId: "dual_delta",
          producerVersion: "1.0.0",
          inputOutputKeys: ["replay:r1"],
          paramsHash: "h1",
        },
        labelA: "AF7",
        labelB: "AF8",
        alignmentMode: "shared_clock",
        syncOffsetUs: 0,
        status: "valid",
        units: "signed_uV^2/Hz",
        frequenciesHz: [4, 8, 12, 16],
        psdDeltaUv2PerHz: [0.5, -0.25, 1.0, 0.1],
        bandDeltaUv2: { delta: 0, theta: 0, alpha: 0.5, beta: 0, gamma: 0 },
        bandLog2Ratio: { delta: 0, theta: 0, alpha: 0.2, beta: 0, gamma: 0 },
        bandLog2Status: {
          delta: "valid",
          theta: "valid",
          alpha: "valid",
          beta: "valid",
          gamma: "valid",
        },
        deltaCentroidHz: 10,
        deltaEntropy: 0.5,
      };
      return {
        paneBindingRevision: 1,
        deliverySlotId: "spectrum",
        streamOutputKey: "tx:owned-1",
        streamEpoch: 0,
        slotState: "ready",
        frame,
        error: null,
        processorDropCount: 0,
        subscriberDropCount: 0,
      };
    };

    for (let i = 1; i <= 160; i += 1) inst.ingest(makeFrame(i));
    inst.render(tick);

    const readHud = () => {
      const txt = container.textContent;
      return {
        cols: Number(/Columns:\s*(\d+)/.exec(txt)?.[1] ?? 0),
        frames: Number(/Frames:\s*(\d+)/.exec(txt)?.[1] ?? 0),
      };
    };

    const atCap = readHud();
    expect(atCap.cols).toBe(160);
    expect(atCap.frames).toBe(160);

    // Frozen negative control: no new valid frame (including gapped notice) must NOT advance Frames.
    inst.render(tick);
    inst.ingest({
      paneBindingRevision: 1,
      deliverySlotId: "spectrum",
      streamOutputKey: "tx:owned-1",
      streamEpoch: 0,
      slotState: "gapped",
      frame: null,
      error: null,
      processorDropCount: 0,
      subscriberDropCount: 0,
    });
    inst.render(tick);
    const afterFrozen = readHud();
    expect(afterFrozen.cols).toBe(160);
    expect(afterFrozen.frames).toBe(160);
    expect(afterFrozen.frames > atCap.frames).toBe(false);

    // Running stream at capacity: 1 more valid frame keeps Columns capped at 160 while advancing Frames.
    inst.ingest(makeFrame(161));
    inst.render(tick);
    const afterLive = readHud();
    expect(afterLive.cols).toBe(160);
    expect(afterLive.frames).toBe(161);
    expect(afterLive.frames > atCap.frames).toBe(true);

    inst.dispose();
  });
});
