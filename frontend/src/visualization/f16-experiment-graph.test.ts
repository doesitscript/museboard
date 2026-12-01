/**
 * F16 regression tests: faithful logical experiment DAG serialization and
 * topological reconstruction after complete runtime teardown (including
 * non-default transform params, shared derived consumers, and transform-of-transform).
 */
import { describe, expect, it, vi } from "vitest";
import type {
  ExperimentRecord,
  VisualizationSourcesInventory,
} from "./contracts";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "./experiment-serializer";

describe("F16 faithful experiment DAG serialization & reconstruction", () => {
  it("preserves non-default upstream transform params (256 vs pane 512), sharing, and transform-of-transform topology", () => {
    const inventory: VisualizationSourcesInventory = {
      live: null,
      captures: [
        {
          capture_id: "cap-a",
          status: "stopped",
          sample_count: 1024,
          elapsed_seconds: 4.0,
          started_at: "2026-11-30T12:00:00Z",
          mode: "continuous",
          marker_ranges: [],
        },
      ],
      playback_groups: [],
      active_outputs: [
        {
          stream_output_key: "replay:pb-1",
          resource_kind: "replay",
          label: "Replay cap-a",
          output_ids: { raw: "time_series" },
          units_by_output: { raw: "uV" },
          channels: ["TP9", "AF7", "AF8", "TP10"],
          capture_id: "cap-a",
          transform_id: null,
          transform_version: null,
        },
        {
          stream_output_key: "tx:welch256",
          resource_kind: "transform",
          label: "welch_psd@1.0.0",
          output_ids: { psd: "psd_spectrum" },
          units_by_output: { psd: "uV^2/Hz" },
          channels: ["AF7"],
          capture_id: null,
          transform_id: "welch_psd",
          transform_version: "1.0.0",
          transform_params: {
            window_samples: 256,
            hop_samples: 32,
            detrend: "constant",
          },
          input_bindings: {
            signal: {
              stream_output_key: "replay:pb-1",
              output_id: "raw",
              projection: {
                channels: ["AF7"],
                aggregationKind: "single_channel",
              },
            },
          },
        },
        {
          stream_output_key: "tx:chained",
          resource_kind: "transform",
          label: "custom_post@1.0.0",
          output_ids: { psd: "psd_spectrum" },
          units_by_output: { psd: "uV^2/Hz" },
          channels: ["AF7"],
          capture_id: null,
          transform_id: "custom_post",
          transform_version: "1.0.0",
          transform_params: { gain: 2.5 },
          input_bindings: {
            spectrum: {
              stream_output_key: "tx:welch256",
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

    const panes: WorkspacePaneModel[] = [
      {
        paneId: "pane-psd-1",
        title: "PSD Consumer 1",
        pluginId: "scientific-psd-bands",
        pluginConfig: { windowSamples: "512" }, // inactive local setting must NOT replace upstream 256
        sourceValue: "derived:tx:welch256|psd",
        channelModeId: "AF7",
        loop: true,
        speed: 1.0,
        groupId: null,
      },
      {
        paneId: "pane-psd-2",
        title: "PSD Shared Consumer 2",
        pluginId: "scientific-spectrogram",
        pluginConfig: {},
        sourceValue: "derived:tx:welch256|psd",
        channelModeId: "AF7",
        loop: true,
        speed: 1.0,
        groupId: null,
      },
      {
        paneId: "pane-chained",
        title: "Chained Consumer",
        pluginId: "scientific-psd-bands",
        pluginConfig: {},
        sourceValue: "derived:tx:chained|psd",
        channelModeId: "AF7",
        loop: true,
        speed: 1.0,
        groupId: null,
      },
    ];

    const spec = buildExperimentSpec("F16 DAG Test", "", panes, {}, inventory);

    // 1. Exact upstream transform parameters are persisted (not `{}`)
    const welchTx = spec.logicalTransforms.find(
      (t) => t.transformId === "welch_psd",
    );
    expect(welchTx).toBeDefined();
    expect(welchTx?.params).toEqual({
      window_samples: 256,
      hop_samples: 32,
      detrend: "constant",
    });

    // 2. Shared consumers reference the exact same logicalTransformId
    const p1Ref = Object.values(spec.panes[0].userSlotRefs)[0];
    const p2Ref = Object.values(spec.panes[1].userSlotRefs)[0];
    expect(p1Ref?.refKind).toBe("transform");
    expect(p2Ref?.refKind).toBe("transform");
    expect(p1Ref?.logicalId).toBe(p2Ref?.logicalId);

    // 3. Transform-of-transform preserves upstream transform reference
    const chainedTx = spec.logicalTransforms.find(
      (t) => t.transformId === "custom_post",
    );
    expect(chainedTx).toBeDefined();
    expect(chainedTx?.params).toEqual({ gain: 2.5 });
    expect(chainedTx?.inputRefs.spectrum.refKind).toBe("transform");
    expect(chainedTx?.inputRefs.spectrum.logicalId).toBe(
      welchTx?.logicalTransformId,
    );

    // 4. Reconstructing panes NEVER collapses a derived transform ref into plain "capture:cap-a"
    const record: ExperimentRecord = {
      id: "exp-f16",
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
      unsupportedSchemaVersion: false,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      spec,
    };
    const rebuilt = reconstructPanesFromExperiment(record, {
      ...inventory,
      active_outputs: [], // complete runtime teardown!
    });
    expect(rebuilt[0].sourceValue).not.toBe("capture:cap-a");
    expect(rebuilt[0].sourceValue.startsWith("derived:")).toBe(true);
    expect(rebuilt[1].sourceValue).toBe(rebuilt[0].sourceValue);
    expect(rebuilt[2].sourceValue.startsWith("derived:")).toBe(true);
    expect(rebuilt[2].sourceValue).not.toBe(rebuilt[0].sourceValue);
    expect(vi.isMockFunction(vi.fn())).toBe(true);
  });
});

import { reconstructExperimentGraph } from "./experiment-reconstructor";
import { PlaybackManager } from "./playback-manager";
import { createFakeVizApi } from "./stream-playback-markers.test";

describe("F16 topological runtime reconstruction after complete teardown", () => {
  it("instantiates fresh replays and chained transforms in topological order with exact saved params", async () => {
    const fake = createFakeVizApi();
    const pm = new PlaybackManager(fake.api, "client-reopen");
    const inventory: VisualizationSourcesInventory = {
      live: null,
      captures: [
        {
          capture_id: "cap-a",
          status: "stopped",
          sample_count: 1024,
          elapsed_seconds: 4.0,
          started_at: "2026-11-30T12:00:00Z",
          mode: "continuous",
          marker_ranges: [],
        },
      ],
      playback_groups: [],
      active_outputs: [
        {
          stream_output_key: "replay:old-1",
          resource_kind: "replay",
          label: "Replay cap-a",
          output_ids: { raw: "time_series" },
          units_by_output: { raw: "uV" },
          channels: ["AF7"],
          capture_id: "cap-a",
          transform_id: null,
          transform_version: null,
        },
        {
          stream_output_key: "tx:old-welch256",
          resource_kind: "transform",
          label: "welch_psd@1.0.0",
          output_ids: { psd: "psd_spectrum" },
          units_by_output: { psd: "uV^2/Hz" },
          channels: ["AF7"],
          capture_id: null,
          transform_id: "welch_psd",
          transform_version: "1.0.0",
          transform_params: {
            window_samples: 256,
            hop_samples: 32,
            detrend: "constant",
          },
          input_bindings: {
            signal: {
              stream_output_key: "replay:old-1",
              output_id: "raw",
              projection: {
                channels: ["AF7"],
                aggregationKind: "single_channel",
              },
            },
          },
        },
        {
          stream_output_key: "tx:old-chain",
          resource_kind: "transform",
          label: "custom_post@1.0.0",
          output_ids: { psd: "psd_spectrum" },
          units_by_output: { psd: "uV^2/Hz" },
          channels: ["AF7"],
          capture_id: null,
          transform_id: "custom_post",
          transform_version: "1.0.0",
          transform_params: { gain: 2.5 },
          input_bindings: {
            spectrum: {
              stream_output_key: "tx:old-welch256",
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

    const spec = buildExperimentSpec(
      "Reopen DAG",
      "",
      [
        {
          paneId: "p1",
          title: "PSD 1",
          pluginId: "scientific-psd-bands",
          pluginConfig: { windowSamples: "512" },
          sourceValue: "derived:tx:old-welch256|psd",
          channelModeId: "AF7",
          loop: true,
          speed: 1,
          groupId: null,
        },
        {
          paneId: "p2",
          title: "PSD Shared",
          pluginId: "scientific-spectrogram",
          pluginConfig: {},
          sourceValue: "derived:tx:old-welch256|psd",
          channelModeId: "AF7",
          loop: true,
          speed: 1,
          groupId: null,
        },
        {
          paneId: "p3",
          title: "Chained",
          pluginId: "scientific-psd-bands",
          pluginConfig: {},
          sourceValue: "derived:tx:old-chain|psd",
          channelModeId: "AF7",
          loop: true,
          speed: 1,
          groupId: null,
        },
      ],
      {},
      inventory,
    );

    const record: ExperimentRecord = {
      id: "exp-reopen",
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
      unsupportedSchemaVersion: false,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      spec,
    };

    const rebuilt = await reconstructExperimentGraph({
      record,
      inventory: { ...inventory, active_outputs: [] },
      client: fake.api,
      playbackManager: pm,
      clientId: "client-reopen",
    });

    // Exact topological creation order: welch_psd(256) first, then custom_post(2.5) referencing welch's fresh stream key
    expect(fake.transformCalls).toHaveLength(2);
    expect(fake.transformCalls[0].transform_id).toBe("welch_psd");
    expect(fake.transformCalls[0].params).toEqual({
      window_samples: 256,
      hop_samples: 32,
      detrend: "constant",
    });
    expect(fake.transformCalls[1].transform_id).toBe("custom_post");
    expect(fake.transformCalls[1].params).toEqual({ gain: 2.5 });
    expect(
      fake.transformCalls[1].input_bindings.spectrum.stream_output_key,
    ).toContain("welch_psd");

    // Zero stale runtime IDs; shared consumers bind to the exact same fresh derived stream key
    expect(rebuilt.panes[0].sourceValue).not.toContain("old-welch256");
    expect(rebuilt.panes[0].sourceValue).toBe(rebuilt.panes[1].sourceValue);
    expect(rebuilt.panes[2].sourceValue).not.toBe(rebuilt.panes[0].sourceValue);
    await pm.dispose();
  });
});
