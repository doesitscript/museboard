// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ExperimentRecord,
  ExperimentSpec,
  ExperimentSummary,
  VisualizationSourcesInventory,
} from "../contracts";
import {
  decodeAcquireLeaseReply,
  decodeCreateReplayReply,
  decodeCreateTransformReply,
  decodeTransformDescriptors,
  decodeUpdateReplayReply,
  decodeVisualizationSources,
  decodeVisualizationStatus,
} from "../decode-api";
import { decodeExperimentRecord, decodeExperimentSpec } from "../decode";
import {
  buildExperimentSpec,
  type WorkspacePaneModel,
} from "../experiment-serializer";
import { GpuContextLeasePool } from "../gpu-budget";
import { PaneInstanceManager } from "../instance-manager";
import { PlaybackManager } from "../playback-manager";
import { ensureBuiltinPluginsRegistered } from "../plugins/builtin";
import { createFakeVizApi } from "../stream-playback-markers.test";
import { PaneHeader } from "./PaneHeader";
import { PlaybackLoopBar } from "./PlaybackLoopBar";
import { VisualizationPaneView } from "./VisualizationPaneView";

afterEach(() => {
  cleanup();
});

const SAMPLE_INVENTORY: VisualizationSourcesInventory = {
  live: {
    run_id: "run-live-1",
    stream_output_key: "live:run-live-1",
    output_id: "raw",
    payload_kind: "time_series",
    units: "uV",
    channels: ["TP9", "AF7", "AF8", "TP10"],
  },
  captures: [
    {
      capture_id: "cap-1",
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
      stream_output_key: "xform:welch-1",
      resource_kind: "transform",
      label: "Welch PSD",
      output_ids: { psd: "psd_spectrum" },
      units_by_output: { psd: "uV^2/Hz" },
      channels: ["AF7"],
      capture_id: "cap-1",
      transform_id: "welch_psd",
      transform_version: "1.0.0",
    },
  ],
};

describe("Phase 3 full pane lifecycle, save/teardown/reopen, and REST decoders", () => {
  it("decodes all visualization REST replies and complete ExperimentSpec graphs", () => {
    expect(
      decodeVisualizationStatus({
        enabled: true,
        live_run_id: "run-1",
        capture_count: 2,
        active_leases: 1,
        active_replays: 0,
        active_transforms: 1,
      }).enabled,
    ).toBe(true);
    expect(
      decodeAcquireLeaseReply({
        lease_id: "l1",
        stream_output_key: "live:run-1",
        output_id: "raw",
        stream_epoch: 0,
        initial_slot_state: "warming_up",
      }).lease_id,
    ).toBe("l1");
    expect(
      decodeCreateReplayReply({
        playback_id: "pb1",
        group_id: null,
        stream_output_key: "replay:pb1",
        stream_epoch: 0,
        lease_id: "l2",
      }).playback_id,
    ).toBe("pb1");
    expect(
      decodeUpdateReplayReply({
        id: "pb1",
        kind: "playback",
        stream_epoch: 1,
        paused: false,
        loop: true,
        speed: 1.5,
        position_seconds: 2.0,
        group_id: null,
        member_ids: null,
      }).speed,
    ).toBe(1.5);
    expect(
      decodeCreateTransformReply({
        instance_key: "tx1",
        stream_output_key: "xform:tx1",
        output_ids: ["psd"],
        stream_epoch: 0,
        lease_id: "l3",
      }).output_ids,
    ).toEqual(["psd"]);
    expect(decodeVisualizationSources(SAMPLE_INVENTORY).captures).toHaveLength(
      1,
    );
    expect(
      decodeTransformDescriptors([
        {
          transform_id: "welch_psd",
          version: "1.0.0",
          input_slots: {},
          output_schemas: { psd: "psd_spectrum" },
          params_schema: {},
        },
      ]),
    ).toHaveLength(1);

    const spec = buildExperimentSpec(
      "Full Graph",
      "With derived transform",
      [
        {
          paneId: "p-derived",
          title: "PSD",
          pluginId: "scientific-psd-bands",
          pluginConfig: { windowSamples: "256" },
          sourceValue: "derived:xform:welch-1|psd",
          channelModeId: "spectral_power_mean",
          loop: true,
          speed: 1.0,
          groupId: null,
        },
      ],
      { grid: { width: 800 } },
      SAMPLE_INVENTORY,
    );
    expect(spec.logicalTransforms).toHaveLength(1);
    const decoded = decodeExperimentSpec(spec);
    expect(decoded.panes).toHaveLength(1);
    expect(
      decodeExperimentRecord({
        id: "exp-1",
        createdAt: "2026-11-30T12:00:00Z",
        updatedAt: "2026-11-30T12:00:00Z",
        spec,
        missingCaptureIds: [],
        markerDriftWarnings: [],
        unsupportedSchemaVersion: false,
      }).spec?.name,
    ).toBe("Full Graph");
  });
});

describe("Phase 3 VisualizationPaneView full lifecycle and save/teardown/reopen (C2-G)", () => {
  it("mounts VisualizationPaneView, switches Live -> Capture, saves, tears down leases, and exercises controls", async () => {
    ensureBuiltinPluginsRegistered();
    const fake = createFakeVizApi();
    fake.api.createExperiment = vi.fn((spec: ExperimentSpec) => {
      const rec: ExperimentRecord = {
        id: "exp-saved-1",
        createdAt: "2026-11-30T12:00:00Z",
        updatedAt: "2026-11-30T12:00:00Z",
        spec,
        missingCaptureIds: [],
        markerDriftWarnings: [],
        unsupportedSchemaVersion: false,
      };
      return Promise.resolve(rec);
    });
    fake.api.listExperiments = vi.fn(
      (): Promise<readonly ExperimentSummary[]> => Promise.resolve([]),
    );

    const pool = new GpuContextLeasePool(6);
    const poolNotifications = vi.fn();
    const unsubPool = pool.subscribe(poolNotifications);
    const mgr = new PaneInstanceManager(pool);
    const pm = new PlaybackManager(fake.api, "client-e2e");

    const pane: WorkspacePaneModel = {
      paneId: "pane-live",
      title: "Waveform",
      pluginId: "scientific-waveform",
      pluginConfig: { scaleUv: 200 },
      sourceValue: "live",
      channelModeId: "ALL",
      loop: true,
      speed: 1.0,
      groupId: null,
    };

    const onUpdate = vi.fn();
    const { rerender, unmount } = render(
      <VisualizationPaneView
        pane={pane}
        clientId="client-e2e"
        api={fake.api}
        instanceManager={mgr}
        playbackManager={pm}
        markerChannel={null}
        inventory={SAMPLE_INVENTORY}
        pluginChoices={[
          { pluginId: "raw-stream", displayName: "None (Raw Stream)" },
          {
            pluginId: "scientific-waveform",
            displayName: "Calibrated Multichannel Waveform",
          },
          {
            pluginId: "scientific-spectrogram",
            displayName: "Scrolling Time-Frequency Spectrogram",
          },
          {
            pluginId: "scientific-psd-bands",
            displayName: "Live Welch PSD & Canonical 5-Band Spectrum",
          },
        ]}
        visible={true}
        onUpdatePane={onUpdate}
        onDuplicate={vi.fn()}
        onClose={vi.fn()}
        onInventoryDirty={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(fake.leaseCalls.length).toBeGreaterThanOrEqual(1);
    });
    expect(poolNotifications).toHaveBeenCalled();

    // Toggle settings drawer & change source to capture:cap-1.
    fireEvent.click(screen.getByTestId("pane-settings-btn-pane-live"));
    expect(screen.getByTestId("settings-drawer-pane-live")).toBeTruthy();

    rerender(
      <VisualizationPaneView
        pane={{ ...pane, sourceValue: "capture:cap-1" }}
        clientId="client-e2e"
        api={fake.api}
        instanceManager={mgr}
        playbackManager={pm}
        markerChannel={null}
        inventory={SAMPLE_INVENTORY}
        pluginChoices={[
          { pluginId: "raw-stream", displayName: "None (Raw Stream)" },
          {
            pluginId: "scientific-waveform",
            displayName: "Calibrated Multichannel Waveform",
          },
        ]}
        visible={true}
        onUpdatePane={onUpdate}
        onDuplicate={vi.fn()}
        onClose={vi.fn()}
        onInventoryDirty={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(pm.listReplays()).toHaveLength(1);
    });

    // Save logical experiment, tear down ALL runtime leases, verify 0 active leases.
    const saved = await fake.api.createExperiment(
      buildExperimentSpec("Saved Cycle", "", [
        { ...pane, sourceValue: "capture:cap-1" },
      ]),
    );
    expect(saved.spec?.logicalSources[0].captureId).toBe("cap-1");
    unmount();
    await waitFor(() => {
      expect(fake.activeLeases.size).toBe(0);
    });

    // Exercise PaneHeader + PlaybackLoopBar controls directly.
    const onPause = vi.fn();
    const onSeek = vi.fn();
    const onGroup = vi.fn();
    render(
      <>
        <PaneHeader
          paneId="p-hdr"
          pluginId="raw-stream"
          plugins={[
            { pluginId: "raw-stream", displayName: "None (Raw Stream)" },
          ]}
          mappingEntries={[]}
          settingsOpen={false}
          statusLabel="active"
          isStaleInput={true}
          onPluginChange={vi.fn()}
          onToggleSettings={vi.fn()}
          onDuplicate={vi.fn()}
          onClose={vi.fn()}
        />
        <PlaybackLoopBar
          paneId="p-hdr"
          isCaptureSource={true}
          paused={false}
          loop={true}
          speed={1}
          groupId={null}
          positionSeconds={1.0}
          durationSeconds={4.0}
          availableGroups={["group-beta"]}
          onTogglePause={onPause}
          onRestart={vi.fn()}
          onSeek={onSeek}
          onToggleLoop={vi.fn()}
          onSpeedChange={vi.fn()}
          onGroupChange={onGroup}
        />
      </>,
    );
    fireEvent.click(screen.getByTestId("pane-pause-p-hdr"));
    fireEvent.change(screen.getByTestId("pane-scrub-p-hdr"), {
      target: { value: "2.5" },
    });
    fireEvent.change(screen.getByTestId("pane-group-p-hdr"), {
      target: { value: "group-alpha" },
    });
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(onSeek).toHaveBeenCalledWith(2.5);
    expect(onGroup).toHaveBeenCalledWith("group-alpha");

    unsubPool();
    mgr.dispose();
    await pm.dispose();
  });
});
