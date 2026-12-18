// @vitest-environment jsdom
/**
 * Cycle 013 failing-first regressions for F23 (host-owned preset persistence),
 * F24 (independent & swappable left/right slots), F25 (explicit old WebGL
 * context release on repeated restoration), plus stale-tick & mid-import abort.
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useCallback, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { VisualizationPaneView } from "../../components/VisualizationPaneView";
import type {
  AcquireLeaseBody,
  RenderTickState,
  VisualizationSourcesInventory,
} from "../../contracts";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "../../experiment-serializer";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import { PlaybackManager } from "../../playback-manager";
import { registerPlugin } from "../../registry";
import { createFakeVizApi } from "../../stream-playback-markers.test";
import { butterchurnPlugin, createButterchurnRenderer } from "./index";
import type { ButterchurnEngineModule, ButterchurnVisualizer } from "./runtime";

function makeTrackedContextHarness() {
  const activeContexts = new Set<HTMLCanvasElement>();
  const loseCallsByCanvas = new Map<HTMLCanvasElement, number>();
  const createdCanvases: HTMLCanvasElement[] = [];
  const loadedPresetNames: string[] = [];
  const renderCounts: number[] = [];

  const presets: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
    _Mig_085: {
      name: "_Mig_085",
      baseVals: { warp: 0, wave_a: 0 },
      warp: "",
      comp: "",
      waves: [{}, {}],
    },
    "Zylot - Star Ornament": {
      name: "Zylot - Star Ornament",
      baseVals: { warp: 0, wave_a: 0 },
      warp: "",
      comp: "",
      shapes: [
        { baseVals: { enabled: 1 } },
        { baseVals: { enabled: 1 } },
        { baseVals: { enabled: 1 } },
        { baseVals: { enabled: 1 } },
      ],
    },
  };

  function instrumentCanvas(canvas: HTMLCanvasElement): void {
    activeContexts.add(canvas);
    loseCallsByCanvas.set(canvas, 0);
    const fakeGl = {
      getExtension: (extName: string) =>
        extName === "WEBGL_lose_context"
          ? {
              loseContext: () => {
                activeContexts.delete(canvas);
                loseCallsByCanvas.set(
                  canvas,
                  (loseCallsByCanvas.get(canvas) ?? 0) + 1,
                );
              },
            }
          : null,
    };
    Object.defineProperty(canvas, "getContext", {
      configurable: true,
      value: (kind: string) =>
        kind === "webgl2" || kind === "webgl" ? fakeGl : null,
    });
  }

  const loader = vi.fn((): Promise<ButterchurnEngineModule> => {
    return Promise.resolve({
      createVisualizer: (_ctx, canvas): ButterchurnVisualizer => {
        instrumentCanvas(canvas);
        createdCanvases.push(canvas);
        const idx = renderCounts.length;
        renderCounts.push(0);
        return {
          setRendererSize: vi.fn(),
          loadPreset: vi.fn((preset: Readonly<Record<string, unknown>>) => {
            loadedPresetNames.push(
              typeof preset.name === "string" ? preset.name : "",
            );
          }),
          render: vi.fn(() => {
            renderCounts[idx] += 1;
          }),
        };
      },
      getPresets: () => presets,
    });
  });

  return {
    loader,
    activeContexts,
    loseCallsByCanvas,
    createdCanvases,
    loadedPresetNames,
    renderCounts,
  };
}

function makeTick(overrides: Partial<RenderTickState> = {}): RenderTickState {
  return {
    paneBindingRevision: 1,
    clockOwnerSlotId: "left",
    hostTimestampMs: 100,
    hostDeltaSec: 0.016,
    recordingDeltaSinceLastRenderSec: 0.016,
    hasNewDataSinceLastRender: true,
    isStaleInput: false,
    staleDurationSec: 0,
    paused: false,
    slotEpochs: { left: 1, right: 1 },
    ...overrides,
  };
}

describe("F23 — HUD preset persists through host config across save, reopen, duplicate, and eviction", () => {
  it("propagates HUD preset choice to host pluginConfig so save/reopen and eviction/reactivation keep Beta", async () => {
    const harness = makeTrackedContextHarness();
    const im = new PaneInstanceManager(new GpuContextLeasePool());
    const hostUpdates: Record<string, unknown>[] = [];
    let hostPane: WorkspacePaneModel = {
      paneId: "bc-f23",
      title: "Butterchurn",
      pluginId: "butterchurn",
      pluginConfig: butterchurnPlugin.defaultConfig(),
      sourceValue: "live",
      channelModeId: "AF7",
      loop: true,
      speed: 1.0,
      groupId: null,
    };

    const descriptor = {
      ...butterchurnPlugin,
      createInstance: (
        init: Parameters<typeof butterchurnPlugin.createInstance>[0],
      ) => createButterchurnRenderer(init, harness.loader),
    };
    const container = document.createElement("div");
    await im.mountPane({
      paneId: hostPane.paneId,
      descriptor,
      container,
      initialConfig: hostPane.pluginConfig,
      initialVisible: true,
      onConfigUpdate: (patch: Record<string, unknown>) => {
        hostUpdates.push(patch);
        hostPane = {
          ...hostPane,
          pluginConfig: { ...hostPane.pluginConfig, ...patch },
        };
      },
    });

    // Select Zylot - Star Ornament via real HUD button
    const nextBtn = container.querySelector<HTMLButtonElement>(
      "[data-testid='butterchurn-preset-next']",
    );
    expect(nextBtn).not.toBeNull();
    nextBtn?.click();

    expect(hostUpdates).toContainEqual({
      presetName: "Zylot - Star Ornament",
      mappingId: "star_ornament_r02_orbit_r01_shift_v1",
      migratedFromPreset: undefined,
    });
    expect(hostPane.pluginConfig.presetName).toBe("Zylot - Star Ornament");

    // Save via buildExperimentSpec & reopen via reconstructPanesFromExperiment
    const spec = buildExperimentSpec(
      "F23 Preset Test",
      "",
      [hostPane],
      {},
      null,
    );
    expect(spec.panes[0].pluginConfig.presetName).toBe("Zylot - Star Ornament");
    expect(spec.panes[0].presetId).toBe("Zylot - Star Ornament");
    expect(spec.panes[0].configSchemaVersion).toBe(2);

    const reopened = reconstructPanesFromExperiment(
      {
        id: "exp-f23",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        spec,
        missingCaptureIds: [],
        markerDriftWarnings: [],
        unsupportedSchemaVersion: false,
      },
      null,
    );
    expect(reopened[0].pluginConfig.presetName).toBe("Zylot - Star Ornament");

    // Evict & reactivate -> must remount with Zylot - Star Ornament, not _Mig_085!
    im.setVisibility("bc-f23", false);
    const evictedPool = new GpuContextLeasePool(1);
    const imEvict = new PaneInstanceManager(evictedPool);
    const cEvict = document.createElement("div");
    await imEvict.mountPane({
      paneId: "bc-evict",
      descriptor,
      container: cEvict,
      initialConfig: reopened[0].pluginConfig,
      initialVisible: true,
    });
    expect(
      cEvict.querySelector<HTMLSelectElement>(
        "[data-testid='butterchurn-preset-select']",
      )?.value,
    ).toBe("Zylot - Star Ornament");

    im.dispose();
    imEvict.dispose();
  });
});

describe("F24 — independent left/right slot persistence through experiment serializer", () => {
  it("saves and reconstructs distinct left and right userSlotRefs while preserving legacy single-slot records", () => {
    const inventory: VisualizationSourcesInventory = {
      live: {
        run_id: "run-1",
        stream_output_key: "live:run-1",
        output_id: "raw",
        payload_kind: "time_series",
        units: "uV",
        channels: ["TP9", "AF7", "AF8", "TP10"],
      },
      captures: [
        {
          capture_id: "cap-r",
          status: "stopped",
          sample_count: 1024,
          elapsed_seconds: 4,
          started_at: "2026-12-01T00:00:00Z",
          mode: "continuous",
          marker_ranges: [],
        },
      ],
      playback_groups: [],
      active_outputs: [],
    };

    const pane: WorkspacePaneModel = {
      paneId: "bc-slots",
      title: "Stereo Butterchurn",
      pluginId: "butterchurn",
      pluginConfig: butterchurnPlugin.defaultConfig(),
      sourceValue: "live",
      channelModeId: "TP9",
      secondarySlots: {
        right: { sourceValue: "capture:cap-r", channelModeId: "TP10" },
      },
      loop: true,
      speed: 1.0,
      groupId: null,
    };

    const spec = buildExperimentSpec("F24 Stereo", "", [pane], {}, inventory);
    expect(
      Object.keys(spec.panes[0].userSlotRefs).sort((a, b) =>
        a.localeCompare(b),
      ),
    ).toEqual(["left", "right"]);
    expect(spec.panes[0].userSlotRefs.left?.projection.channels).toEqual([
      "TP9",
    ]);
    expect(spec.panes[0].userSlotRefs.right?.projection.channels).toEqual([
      "TP10",
    ]);

    const rebuilt = reconstructPanesFromExperiment(
      {
        id: "exp-f24",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        spec,
        missingCaptureIds: [],
        markerDriftWarnings: [],
        unsupportedSchemaVersion: false,
      },
      inventory,
    );
    expect(rebuilt[0].sourceValue).toBe("live");
    expect(rebuilt[0].channelModeId).toBe("TP9");
    const sec = (
      rebuilt[0] as WorkspacePaneModel & {
        readonly secondarySlots?: Readonly<
          Record<
            string,
            { readonly sourceValue: string; readonly channelModeId: string }
          >
        >;
      }
    ).secondarySlots;
    expect(sec?.right).toMatchObject({
      sourceValue: "capture:cap-r",
      channelModeId: "TP10",
      logicalSourceId: "src-2",
      loop: true,
      speed: 1,
      groupId: null,
    });
  });
});

describe("F25 — explicit old WebGL context release across repeated restorations, mid-import abort & stale tick", () => {
  it("releases each restored old canvas context before replacement creation and leaves 0 active contexts on dispose", async () => {
    const harness = makeTrackedContextHarness();
    const container = document.createElement("div");
    const renderer = createButterchurnRenderer(
      {
        paneId: "bc-f25",
        initialConfig: butterchurnPlugin.defaultConfig(),
      },
      harness.loader,
    );

    await renderer.mount(container, new AbortController().signal);
    expect(harness.activeContexts.size).toBe(1);
    const c0 = harness.createdCanvases[0];

    // Restoration cycle 1
    c0.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    c0.dispatchEvent(new Event("webglcontextrestored"));
    expect(harness.loseCallsByCanvas.get(c0)).toBe(1);
    expect(harness.activeContexts.size).toBe(1);
    expect(harness.activeContexts.has(c0)).toBe(false);

    // Restoration cycle 2
    const c1 = harness.createdCanvases[1];
    expect(c1).not.toBe(c0);
    c1.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    c1.dispatchEvent(new Event("webglcontextrestored"));
    expect(harness.loseCallsByCanvas.get(c1)).toBe(1);
    expect(harness.activeContexts.size).toBe(1);
    expect(harness.activeContexts.has(c1)).toBe(false);

    // Stale tick invokes 0 render calls and shows frozen snapshot
    renderer.render(makeTick({ isStaleInput: true }));
    expect(harness.renderCounts[2]).toBe(0);
    expect(
      container.querySelector<HTMLCanvasElement>(
        "[data-testid='butterchurn-frozen-snapshot']",
      )?.style.display,
    ).toBe("block");

    // Final dispose leaves 0 active contexts
    renderer.dispose();
    expect(harness.activeContexts.size).toBe(0);
  });

  it("cancels cleanly when AbortSignal aborts while lazy engine import is pending", async () => {
    let resolveEngine!: (mod: ButterchurnEngineModule) => void;
    const pendingLoader = vi.fn(
      () =>
        new Promise<ButterchurnEngineModule>((resolve) => {
          resolveEngine = resolve;
        }),
    );
    const createVizSpy = vi.fn();
    const ac = new AbortController();
    const renderer = createButterchurnRenderer(
      {
        paneId: "bc-mid-abort",
        initialConfig: butterchurnPlugin.defaultConfig(),
      },
      pendingLoader,
    );

    const mountPromise = renderer.mount(
      document.createElement("div"),
      ac.signal,
    );
    ac.abort();
    resolveEngine({
      createVisualizer: createVizSpy,
      getPresets: () => ({}),
    });
    await mountPromise;
    expect(createVizSpy).not.toHaveBeenCalled();
  });

  it("mounts VisualizationPaneView with real TransformBinder, swaps left/right slots, and reuses direct lease when only left channel changes (F24)", async () => {
    const harness = makeTrackedContextHarness();
    const fakeDescriptor = {
      ...butterchurnPlugin,
      createInstance: (
        init: Parameters<typeof butterchurnPlugin.createInstance>[0],
      ) => createButterchurnRenderer(init, harness.loader),
    };
    registerPlugin("butterchurn", () => Promise.resolve(fakeDescriptor));

    const fake = createFakeVizApi();
    const acquireCalls: AcquireLeaseBody[] = [];
    const origAcquire = fake.api.acquireLease.bind(fake.api);
    const wrappedApi = {
      ...fake.api,
      acquireLease: (body: AcquireLeaseBody) => {
        acquireCalls.push(body);
        return origAcquire(body);
      },
    };
    const im = new PaneInstanceManager(new GpuContextLeasePool());
    const pm = new PlaybackManager(wrappedApi, "client-f24-ui");
    const inventory: VisualizationSourcesInventory = {
      live: {
        run_id: "run-ui",
        stream_output_key: "live:run-ui",
        output_id: "raw",
        payload_kind: "time_series",
        units: "uV",
        channels: ["TP9", "AF7", "AF8", "TP10"],
      },
      captures: [],
      playback_groups: [],
      active_outputs: [],
    };

    const onDuplicate = vi.fn();
    const onClose = vi.fn();
    const onInventoryDirty = vi.fn();

    function Host() {
      const [pane, setPane] = useState<WorkspacePaneModel>({
        paneId: "bc-ui-slots",
        title: "Butterchurn",
        pluginId: "butterchurn",
        pluginConfig: butterchurnPlugin.defaultConfig(),
        sourceValue: "live",
        channelModeId: "AF7",
        secondarySlots: {
          right: { sourceValue: "live", channelModeId: "AF8" },
        },
        loop: true,
        speed: 1.0,
        groupId: null,
      });
      const onUpdatePane = useCallback(
        (_id: string, patch: Partial<WorkspacePaneModel>) => {
          setPane((prev) => ({ ...prev, ...patch }));
        },
        [],
      );
      return (
        <VisualizationPaneView
          pane={pane}
          clientId="client-f24-ui"
          api={wrappedApi}
          instanceManager={im}
          playbackManager={pm}
          markerChannel={null}
          inventory={inventory}
          pluginChoices={[
            { pluginId: "butterchurn", displayName: "Butterchurn Presets" },
          ]}
          visible={true}
          onUpdatePane={onUpdatePane}
          onDuplicate={onDuplicate}
          onClose={onClose}
          onInventoryDirty={onInventoryDirty}
        />
      );
    }

    const { unmount } = render(<Host />);
    await waitFor(() => {
      expect(
        screen.getByTestId("pane-slot-channel-bc-ui-slots-right"),
      ).toBeTruthy();
    });
    await waitFor(() => {
      expect(acquireCalls.length).toBeGreaterThanOrEqual(2);
    });
    const leasesBeforeLeftChange = acquireCalls.length;

    // Change ONLY left channel on the same live stream (AF7 -> TP9):
    // must reuse existing backend direct lease (0 new acquireLease calls!)
    fireEvent.change(screen.getByTestId("pane-channel-bc-ui-slots"), {
      target: { value: "TP9" },
    });
    await waitFor(() => {
      expect(
        screen.getByTestId<HTMLSelectElement>("pane-channel-bc-ui-slots").value,
      ).toBe("TP9");
    });
    expect(acquireCalls).toHaveLength(leasesBeforeLeftChange);

    // Click Swap (⇄): left becomes AF8, right becomes TP9
    fireEvent.click(screen.getByTestId("pane-swap-slots-bc-ui-slots"));
    await waitFor(() => {
      expect(
        screen.getByTestId<HTMLSelectElement>("pane-channel-bc-ui-slots").value,
      ).toBe("AF8");
    });
    expect(
      screen.getByTestId<HTMLSelectElement>(
        "pane-slot-channel-bc-ui-slots-right",
      ).value,
    ).toBe("TP9");

    unmount();
    await pm.dispose();
    im.dispose();
  });
});
