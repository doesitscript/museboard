// @vitest-environment jsdom
/**
 * Synthetic regression for VisualizationPaneView inactive stage cues & Butterchurn below-stage note (DOE-96).
 */

import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./plugins/butterchurn/runtime", () => ({
  loadButterchurnEngine: vi.fn(() =>
    Promise.resolve({
      createVisualizer: () => ({
        setRendererSize: vi.fn(),
        loadPreset: vi.fn(),
        render: vi.fn(),
      }),
      getPresets: () => ({
        _Mig_085: {
          name: "_Mig_085",
          baseVals: { warp: 0, wave_a: 0 },
          warp: "",
          comp: "",
          waves: [{}, {}],
        },
      }),
    }),
  ),
}));

import { VisualizationPaneView } from "./components/VisualizationPaneView";
import type {
  DataIngestEvent,
  TimeSeriesFrame,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "./contracts";
import type { WorkspacePaneModel } from "./experiment-serializer";
import { GpuContextLeasePool } from "./gpu-budget";
import { PaneInstanceManager } from "./instance-manager";
import { PlaybackManager } from "./playback-manager";
import { ensureBuiltinPluginsRegistered } from "./plugins/builtin";

const SYNTH_INVENTORY: VisualizationSourcesInventory = {
  live: {
    run_id: "run-live-1",
    stream_output_key: "live:run-live-1",
    output_id: "raw",
    payload_kind: "time_series",
    units: "uV",
    channels: ["TP9", "AF7", "AF8", "TP10"],
  },
  captures: [],
  playback_groups: [],
  active_outputs: [],
};

function makeFakeVizApi(): VisualizationApi {
  let leaseCounter = 0;
  return {
    status: vi.fn(() =>
      Promise.resolve({
        enabled: true,
        live_run_id: "run-live-1",
        capture_count: 0,
        active_leases: 0,
        active_replays: 0,
        active_transforms: 0,
      }),
    ),
    sources: vi.fn(() => Promise.resolve(SYNTH_INVENTORY)),
    listTransforms: vi.fn(() => Promise.resolve([])),
    acquireLease: vi.fn(() => {
      leaseCounter += 1;
      return Promise.resolve({
        lease_id: `lease-${String(leaseCounter)}`,
        stream_output_key: "live:run-live-1",
        output_id: "raw",
        stream_epoch: 1,
        initial_slot_state: "warming_up" as const,
      });
    }),
    releaseLease: vi.fn(() => Promise.resolve()),
    createReplay: vi.fn(() => Promise.reject(new Error("unused"))),
    updateReplay: vi.fn(() => Promise.reject(new Error("unused"))),
    createTransformInstance: vi.fn(() => Promise.reject(new Error("unused"))),
    subscribeStream: vi.fn(() => () => undefined),
    listExperiments: vi.fn(() => Promise.resolve([])),
    getExperiment: vi.fn(() => Promise.reject(new Error("not found"))),
    createExperiment: vi.fn(() => Promise.reject(new Error("unused"))),
    updateExperiment: vi.fn(() => Promise.reject(new Error("unused"))),
    duplicateExperiment: vi.fn(() => Promise.reject(new Error("unused"))),
    exportExperimentUrl: vi.fn(() => "/api/visualization/experiments/export"),
    importExperiment: vi.fn(() => Promise.reject(new Error("unused"))),
    deleteExperiment: vi.fn(() => Promise.resolve()),
  };
}

function makeSlotIngest(deliverySlotId: "left" | "right"): DataIngestEvent {
  const frame: TimeSeriesFrame = {
    schemaVersion: 1,
    kind: "time_series",
    domain: "raw_signal",
    streamEpoch: 1,
    provenance: {
      streamOutputKey: "live:run-live-1",
      producerId: "live_eeg",
      producerVersion: "1.0.0",
      inputOutputKeys: [],
      paramsHash: "synth",
    },
    sampleRateHz: 256,
    timestampSource: "sample-relative",
    elapsedOrigin: "live_session_start",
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
    sampleSequences: [0, 1],
    sampleTimestampsUs: [0, 3906],
    elapsedSecs: [0, 1 / 256],
    samples: [[10], [-10]],
  };
  return {
    paneBindingRevision: 1,
    deliverySlotId,
    streamOutputKey: "live:run-live-1",
    streamEpoch: 1,
    slotState: "ready",
    frame,
    error: null,
    processorDropCount: 0,
    subscriberDropCount: 0,
  };
}

describe("DOE-96 VisualizationPaneView UI cues", () => {
  it("shows obvious inactive cues when no EEG is received and live below-stage note for Butterchurn", async () => {
    ensureBuiltinPluginsRegistered();
    const api = makeFakeVizApi();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4));
    const pm = new PlaybackManager(api, "client-doe96");
    const pane: WorkspacePaneModel = {
      paneId: "pane-bc-ui",
      title: "Butterchurn",
      pluginId: "butterchurn",
      pluginConfig: {},
      sourceValue: "live",
      channelModeId: "AF7",
      loop: true,
      speed: 1.0,
      groupId: null,
    };

    const { unmount } = render(
      <VisualizationPaneView
        pane={pane}
        clientId="client-doe96"
        api={api}
        instanceManager={mgr}
        playbackManager={pm}
        markerChannel={null}
        inventory={SYNTH_INVENTORY}
        pluginChoices={[
          { pluginId: "butterchurn", displayName: "Butterchurn Presets" },
        ]}
        visible={true}
        onUpdatePane={vi.fn()}
        onDuplicate={vi.fn()}
        onClose={vi.fn()}
        onInventoryDirty={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("pane-inactive-banner-pane-bc-ui"),
      ).toBeTruthy();
    });
    const stage = screen.getByTestId("pane-stage-pane-bc-ui");
    expect(stage.className).toContain("viz-pane-stage--inactive");
    const belowNote = screen.getByTestId("pane-below-stage-note-pane-bc-ui");
    expect(belowNote.textContent.toLowerCase()).toContain("no eeg");

    mgr.ingest("pane-bc-ui", makeSlotIngest("left"));
    mgr.ingest("pane-bc-ui", makeSlotIngest("right"));
    await waitFor(() => {
      expect(
        screen.queryByTestId("pane-inactive-banner-pane-bc-ui"),
      ).toBeNull();
    });
    expect(belowNote.textContent.toLowerCase()).toContain("live eeg");

    unmount();
    mgr.dispose();
  });
});
