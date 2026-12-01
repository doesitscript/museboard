// @vitest-environment jsdom
/**
 * C17-B regressions:
 * - Single capture-to-command offset translation at dispatch boundary for
 *   separate groups, shared groups, and ungrouped nonzero offsets
 * - PlaybackLoopBar retention & capture duration resolution when a derived
 *   capture-backed source is swapped into the primary slot
 */

import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { VisualizationPluginDescriptor } from "../../contracts";
import { GpuContextLeasePool } from "../../gpu-budget";
import { PaneInstanceManager } from "../../instance-manager";
import { evaluatePaneClockPlan } from "../../pane-clock-policy";
import { VisualizationPaneView } from "../../components/VisualizationPaneView";
import {
  captureToBackendCommandSec,
  dispatchReplayControl,
} from "../../components/pane-transport";
import { butterchurnPlugin as BUTTERCHURN_PLUGIN } from "./index";
import {
  makeC17Harness,
  makeC17Inventory,
  makeC17Pane,
} from "./f24-c17-dag-and-offsets.test";

vi.mock("./runtime", () => ({
  loadButterchurnVendor: vi.fn(() =>
    Promise.resolve({
      butterchurn: {
        createVisualizer: () => ({
          loadPreset: vi.fn(),
          setRendererSize: vi.fn(),
          render: vi.fn(),
        }),
      },
      presets: {
        "Flexi - predator": { baseVals: {} },
      },
    }),
  ),
}));

const SLOTS = BUTTERCHURN_PLUGIN.userInputSlots;

describe("C17-B: single offset conversion at boundary and derived-primary transport", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("converts capture-time seek to backend command coordinates once for separate and shared groups", () => {
    expect(captureToBackendCommandSec(1.6, 0.2)).toBeCloseTo(1.4, 6);
    expect(captureToBackendCommandSec(0.1, 0.5)).toBe(0);

    const inv = makeC17Inventory();
    const h = makeC17Harness();

    const separatePane = makeC17Pane({
      sourceValue: "capture:cap-a",
      startSeconds: 10,
      endSeconds: 30,
      groupId: "group-a",
      memberOffsetSec: 2,
      secondarySlots: {
        right: {
          sourceValue: "capture:cap-b",
          channelModeId: "AF8",
          startSeconds: 35,
          endSeconds: 55,
          groupId: "group-b",
          memberOffsetSec: 5,
        },
      },
    });
    const sepPlan = evaluatePaneClockPlan(separatePane, SLOTS, inv);
    dispatchReplayControl({
      replayId: "pb-a",
      secondaryReplayIds: { right: "pb-b" },
      pane: separatePane,
      primarySlotId: "left",
      clockPlan: sepPlan,
      playbackManager: h.playbackManager,
      action: "seek",
      extras: { at_seconds: 16 },
      setIncompatibleError: vi.fn(),
    });
    expect(h.controls).toEqual([
      { id: "group-a", body: { action: "seek", at_seconds: 14 } },
      { id: "group-b", body: { action: "seek", at_seconds: 36 } },
    ]);

    h.controls.length = 0;
    const sharedPane = makeC17Pane({
      sourceValue: "capture:cap-a",
      startSeconds: 10,
      endSeconds: 30,
      groupId: "group-shared",
      memberOffsetSec: 2,
      secondarySlots: {
        right: {
          sourceValue: "capture:cap-b",
          channelModeId: "AF8",
          startSeconds: 35,
          endSeconds: 55,
          groupId: "group-shared",
          memberOffsetSec: 5,
        },
      },
    });
    const sharedPlan = evaluatePaneClockPlan(sharedPane, SLOTS, inv);
    dispatchReplayControl({
      replayId: "pb-a",
      secondaryReplayIds: { right: "pb-b" },
      pane: sharedPane,
      primarySlotId: "left",
      clockPlan: sharedPlan,
      playbackManager: h.playbackManager,
      action: "seek",
      extras: { at_seconds: 16 },
      setIncompatibleError: vi.fn(),
    });
    expect(h.controls).toEqual([
      { id: "group-shared", body: { action: "seek", at_seconds: 14 } },
    ]);
  });

  it("retains PlaybackLoopBar with resolved capture duration when a derived source is primary", async () => {
    const inv = makeC17Inventory();
    const h = makeC17Harness();
    const mgr = new PaneInstanceManager(new GpuContextLeasePool(4));
    const derivedPrimaryPane = makeC17Pane({
      sourceValue: "derived:tx:gain7|filtered",
      channelModeId: "AF8",
      startSeconds: undefined,
      endSeconds: undefined,
      secondarySlots: {
        right: {
          sourceValue: "capture:cap-a",
          channelModeId: "AF7",
          startSeconds: 10,
          endSeconds: 30,
        },
      },
    });
    render(
      <VisualizationPaneView
        pane={derivedPrimaryPane}
        clientId="c17-client"
        api={h.api}
        instanceManager={mgr}
        playbackManager={h.playbackManager}
        markerChannel={null}
        inventory={inv}
        pluginChoices={[BUTTERCHURN_PLUGIN as VisualizationPluginDescriptor]}
        visible
        onUpdatePane={vi.fn()}
        onDuplicate={vi.fn()}
        onClose={vi.fn()}
        onInventoryDirty={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByTestId("pane-scrub-bc-c17")).toBeTruthy();
    });
    expect(screen.getByTestId("pane-pause-bc-c17")).toBeTruthy();
    expect(screen.getByTestId("pane-scrub-bc-c17").getAttribute("max")).toBe(
      "60",
    );
    mgr.disposePane("bc-c17");
  });
});
