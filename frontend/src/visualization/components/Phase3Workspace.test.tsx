// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ExperimentRecord,
  VisualizationPluginDescriptor,
} from "../contracts";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "../experiment-serializer";
import { ensureBuiltinPluginsRegistered } from "../plugins/builtin";
import {
  getPlugin,
  registerPluginDescriptor,
  unregisterPlugin,
} from "../registry";
import { ExperimentBar } from "./ExperimentBar";
import { InputControls } from "./InputControls";
import { MappingInfoPopover } from "./MappingInfoPopover";
import { PaneErrorBoundary } from "./PaneErrorBoundary";
import { PlaceholderPane } from "./PlaceholderPane";
import { SettingsDrawer } from "./SettingsDrawer";

afterEach(() => {
  cleanup();
});

describe("Phase 3 extensibility and generic SettingsDrawer (C2-A, UD-01a)", () => {
  it("registers a custom plugin with windowMs via registry.ts only and edits it in generic SettingsDrawer", async () => {
    const customPlugin: VisualizationPluginDescriptor<{ windowMs: number }> = {
      pluginId: "fixture-custom-window",
      pluginVersion: "1.0.0",
      contractVersion: 1,
      configSchemaVersion: 1,
      displayName: "Fixture Custom Window",
      mode: "scientific",
      userInputSlots: [],
      deliverySlots: [],
      configFields: [
        {
          key: "windowMs",
          label: "Custom Window",
          type: "number",
          min: 100,
          max: 2000,
          step: 50,
          unit: "ms",
        },
      ],
      capabilities: {
        gpuContextKind: "none",
        gpuContextsRequired: 0,
        supportsFixedScaling: true,
        supportsDetrend: false,
        supportsDynamicNormalizationToggle: false,
        supportsSmoothingToggle: false,
        supportsPresetCatalog: false,
        supportsSeed: false,
        engineInternalEffects: ["Read-only fixture note"],
      },
      defaultConfig: () => ({ windowMs: 500 }),
      validateConfig: (raw) => {
        const val =
          typeof raw === "object" &&
          raw !== null &&
          typeof (raw as Record<string, unknown>).windowMs === "number"
            ? Number((raw as Record<string, unknown>).windowMs)
            : 500;
        return { windowMs: Math.min(2000, Math.max(100, val)) };
      },
      resolveSubscriptions: () => [],
      createInstance: () => ({
        mount: () => Promise.resolve(),
        ingest: vi.fn(),
        render: vi.fn(),
        reset: vi.fn(),
        onBindingsChange: vi.fn(),
        onConfigChange: vi.fn(),
        onVisibilityChange: vi.fn(),
        resize: vi.fn(),
        describeMapping: () => [],
        dispose: vi.fn(),
      }),
    };

    registerPluginDescriptor(customPlugin);
    const loaded = await getPlugin("fixture-custom-window");
    expect(loaded?.pluginId).toBe("fixture-custom-window");

    const onChange = vi.fn();
    render(
      <SettingsDrawer
        paneId="p-custom"
        configFields={customPlugin.configFields}
        config={customPlugin.defaultConfig()}
        capabilities={customPlugin.capabilities}
        onChange={onChange}
      />,
    );

    const input = screen.getByLabelText("Custom Window (ms)");
    fireEvent.change(input, { target: { value: "750" } });
    expect(onChange).toHaveBeenCalledWith({ windowMs: 750 });

    fireEvent.change(input, { target: { value: "9999" } });
    expect(onChange).toHaveBeenCalledWith({ windowMs: 2000 });

    expect(screen.queryByText(/dynamic normalization/i)).toBeNull();
    expect(screen.queryByText(/smoothing/i)).toBeNull();
    expect(screen.queryByText(/onset/i)).toBeNull();
    expect(screen.getByText("Read-only fixture note")).toBeTruthy();

    unregisterPlugin("fixture-custom-window");
  });
});

describe("Phase 3 logical experiments and placeholders (C2-G)", () => {
  it("serializes logical ExperimentSpec with zero runtime handles and reconstructs placeholders", () => {
    ensureBuiltinPluginsRegistered();
    const panes: WorkspacePaneModel[] = [
      {
        paneId: "pane-1",
        title: "Waveform",
        pluginId: "scientific-waveform",
        pluginConfig: { scaleUv: 150 },
        sourceValue: "capture:cap-1",
        channelModeId: "AF7",
        loop: true,
        speed: 1.5,
        groupId: "group-alpha",
      },
      {
        paneId: "pane-2",
        title: "Removed Plugin",
        pluginId: "removed-plugin-xyz",
        pluginConfig: {},
        sourceValue: "capture:cap-missing",
        channelModeId: "waveform_mix_mean",
        loop: true,
        speed: 1.5,
        groupId: "group-alpha",
      },
    ];

    const spec = buildExperimentSpec("Alpha Comparison", "Notes", panes);
    const json = JSON.stringify(spec);
    expect(json).not.toContain("lease_id");
    expect(json).not.toContain("stream_output_key");
    expect(json).not.toContain("playback_id");
    expect(spec.logicalPlaybackGroups).toHaveLength(1);

    const record: ExperimentRecord = {
      id: "exp-1",
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
      spec,
      missingCaptureIds: ["cap-missing"],
      markerDriftWarnings: [],
      unsupportedSchemaVersion: false,
    };

    const reconstructed = reconstructPanesFromExperiment(record, {
      live: null,
      captures: [
        {
          capture_id: "cap-1",
          status: "stopped",
          sample_count: 512,
          elapsed_seconds: 2,
          started_at: "2026-11-30T12:00:00Z",
          mode: "continuous",
          marker_ranges: [],
        },
      ],
      playback_groups: [],
      active_outputs: [],
    });

    expect(reconstructed).toHaveLength(2);
    expect(reconstructed[0].missingCaptureId).toBeNull();
    expect(reconstructed[0].missingPluginId).toBeNull();
    expect(reconstructed[1].missingCaptureId).toBe("cap-missing");
    expect(reconstructed[1].missingPluginId).toBe("removed-plugin-xyz");

    const onRebind = vi.fn();
    const onSwitch = vi.fn();
    render(
      <>
        <PlaceholderPane
          paneId="p-cap"
          reason="missing_capture"
          missingId="cap-missing"
          onRebindLive={onRebind}
          onSwitchToRaw={onSwitch}
        />
        <PlaceholderPane
          paneId="p-plug"
          reason="missing_plugin"
          missingId="removed-plugin-xyz"
          onRebindLive={onRebind}
          onSwitchToRaw={onSwitch}
        />
      </>,
    );
    fireEvent.click(screen.getByText("Rebind to Live EEG"));
    fireEvent.click(screen.getByText("Switch Renderer to None (Raw)"));
    expect(onRebind).toHaveBeenCalledTimes(1);
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });
});

describe("Phase 3 UD-01a banners, ⓘ popover, and error isolation", () => {
  it("renders unsupported-version banner, ⓘ popover caveats, IncompatibleInputError, and PaneErrorBoundary", () => {
    const futureRec: ExperimentRecord = {
      id: "exp-v99",
      createdAt: "2026-11-30T12:00:00Z",
      updatedAt: "2026-11-30T12:00:00Z",
      spec: null,
      rawSpec: { experimentSchemaVersion: 99 },
      missingCaptureIds: [],
      markerDriftWarnings: [],
      unsupportedSchemaVersion: true,
    };

    render(
      <>
        <ExperimentBar
          experiments={[
            {
              id: "exp-v99",
              name: "Future",
              description: "",
              experimentSchemaVersion: 99,
              paneCount: 1,
              createdAt: "2026-11-30T12:00:00Z",
              updatedAt: "2026-11-30T12:00:00Z",
            },
          ]}
          activeRecord={futureRec}
          busy={false}
          exportUrl={(id) => `/api/visualization/experiments/${id}/export`}
          onSave={vi.fn()}
          onLoad={vi.fn()}
          onDuplicate={vi.fn()}
          onDelete={vi.fn()}
          onImportJson={vi.fn(() => Promise.resolve(true))}
        />
        <MappingInfoPopover
          paneId="p-info"
          entries={[
            {
              id: "m1",
              line: "Linear scale ±200 µV.",
              severity: "normal",
              compatibilityClass: "DIRECT",
              activeLayer: "mapping",
            },
            {
              id: "c1",
              line: "Electrode contact quality unknown (N14).",
              severity: "caveat",
              compatibilityClass: "NO_DIRECT_EQUIVALENT",
              activeLayer: "telemetry",
            },
          ]}
        />
        <InputControls
          paneId="p-inc"
          inventory={null}
          sourceValue="live"
          channelModeId="ALL"
          allowSpectralPowerMean={true}
          incompatibleError={{
            code: "incompatible_payload_kind",
            slotId: "signal",
            expected: "time_series",
            actual: "psd_spectrum",
            message: "Waveform requires time_series",
          }}
          onSourceChange={vi.fn()}
          onChannelModeChange={vi.fn()}
        />
      </>,
    );

    expect(screen.getByTestId("unsupported-schema-banner")).toBeTruthy();
    const dupBtn = screen.getByTestId("experiment-duplicate-btn");
    expect((dupBtn as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByTestId("pane-info-btn-p-info"));
    const popover = screen.getByTestId("pane-info-popover-p-info");
    expect(popover.querySelectorAll("li")).toHaveLength(2);
    expect(popover.querySelector(".viz-caveat")?.textContent).toContain("N14");

    expect(screen.getByTestId("pane-incompatible-p-inc").textContent).toContain(
      "incompatible_payload_kind",
    );

    const spyErr = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    function Boom(): never {
      throw new Error("Pane render exploded");
    }
    const onSwitch = vi.fn();
    render(
      <PaneErrorBoundary paneId="p-err" onSwitchToRaw={onSwitch}>
        <Boom />
      </PaneErrorBoundary>,
    );
    expect(screen.getByTestId("pane-error-p-err").textContent).toContain(
      "Pane render exploded",
    );
    fireEvent.click(screen.getByText("Switch to None (Raw)"));
    expect(onSwitch).toHaveBeenCalledTimes(1);
    spyErr.mockRestore();
  });
});
