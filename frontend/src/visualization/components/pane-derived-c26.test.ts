// @vitest-environment jsdom
/**
 * Deterministic C26-A / F33 production-path regressions:
 * 1. Two-slot Butterchurn consumer after producer close + inventory refresh +
 *    subsequent settings/channel edit + replay replacement via real
 *    `evaluatePaneClockPlan` & `syncPaneBindings`.
 * 2. Retained-source Save/Reopen round-trip (`snapshotLogicalTransformGraph` ->
 *    `buildExperimentSpec` -> `reconstructPanesFromExperiment`) after producer close,
 *    plus UD-02 negative control (`unmappable_upstream_timing` when truly missing).
 */

import { describe, expect, it, vi } from "vitest";
import type {
  ActiveOutputInventory,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "../experiment-serializer";
import { snapshotLogicalTransformGraph } from "../experiment-serializer-helpers";
import type { PaneInstanceManager } from "../instance-manager";
import { evaluatePaneClockPlan } from "../pane-clock-policy";
import type { PlaybackManager } from "../playback-manager";
import { butterchurnPlugin } from "../plugins/butterchurn";
import { spectrogramPlugin } from "../plugins/scientific/spectrogram";
import type { TransformBinder } from "../transform-binder";
import {
  commitProvisionalDerivedLeases,
  createProvisionalDerivedTracker,
  type OwnedDerivedLease,
} from "./pane-derived-sync";
import { syncPaneBindings } from "./pane-sync";
import { captureToBackendCommandSec } from "./pane-transport";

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
    start_seconds: 0,
    end_seconds: 20,
    speed: 1,
    loop: true,
    member_offset_sec: 0,
  };
}

function makeDeltaOut(
  key: string,
  replayKey: string,
  label: string,
): ActiveOutputInventory {
  return {
    stream_output_key: key,
    resource_kind: "transform",
    label,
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
    transform_params: { baseline_policy: "paired_window", window_samples: 256 },
    input_bindings: {
      slotA: {
        stream_output_key: replayKey,
        output_id: "raw",
        projection: { channels: ["AF7"], aggregationKind: "single_channel" },
      },
      slotB: {
        stream_output_key: replayKey,
        output_id: "raw",
        projection: { channels: ["AF8"], aggregationKind: "single_channel" },
      },
    },
  };
}

function makeBaseInventory(
  activeOutputs: ActiveOutputInventory[],
): VisualizationSourcesInventory {
  return {
    live: null,
    captures: [
      {
        capture_id: "cap-1",
        mode: "synthetic",
        status: "completed",
        started_at: "2026-12-08T00:00:00Z",
        sample_count: 5120,
        elapsed_seconds: 20,
        marker_ranges: [],
      },
    ],
    playback_groups: [],
    active_outputs: activeOutputs,
  };
}

function createFakeSyncHarness() {
  let txCounter = 0;
  const createTransformInstance = vi.fn().mockImplementation(() => {
    txCounter += 1;
    return Promise.resolve({
      instance_key: `inst-${String(txCounter)}`,
      stream_output_key: `tx:bc-owned-${String(txCounter)}`,
      output_ids: [
        "waveform_residual",
        "signed_spectral_delta",
        "relational_metrics",
      ],
      stream_epoch: 0,
      lease_id: `lease-tx-${String(txCounter)}`,
    });
  });
  const releaseLease = vi.fn().mockResolvedValue(undefined);
  const api = {
    createTransformInstance,
    releaseLease,
  } as unknown as VisualizationApi;

  let pbCounter = 0;
  const replays = new Map<string, Record<string, unknown>>();
  const releaseReplay = vi.fn().mockImplementation((id: string) => {
    replays.delete(id);
    return Promise.resolve();
  });
  const startReplay = vi
    .fn()
    .mockImplementation((req: Record<string, unknown>) => {
      pbCounter += 1;
      const playbackId = `pb-${String(pbCounter)}`;
      const entry = {
        playbackId,
        streamOutputKey: `replay:bc-r${String(pbCounter)}`,
        captureId: req.captureId,
        leaseId: `lease-pb-${String(pbCounter)}`,
        subscriptionKey: req.subscriptionKey,
        paneId: req.paneId,
        startSeconds: req.startSeconds ?? 0,
        endSeconds: req.endSeconds ?? null,
        groupId: req.groupId ?? null,
        memberOffsetSec: req.memberOffsetSec ?? 0,
        streamEpoch: 0,
        paused: false,
        loop: req.loop ?? true,
        speed: req.speed ?? 1,
        positionSeconds: 0,
      };
      replays.set(playbackId, entry);
      return Promise.resolve(entry);
    });
  const playbackManager = {
    startReplay,
    getReplay: vi.fn().mockImplementation((id: string) => replays.get(id)),
    control: vi.fn().mockResolvedValue(undefined),
    releaseReplay,
  } as unknown as PlaybackManager;

  const reconcile = vi.fn().mockResolvedValue(undefined);
  const binder = { reconcile } as unknown as TransformBinder;
  const instanceManager = {
    setConfig: vi.fn(),
    getInstance: vi.fn().mockReturnValue({ describeMapping: () => [] }),
  } as unknown as PaneInstanceManager;
  return {
    api,
    createTransformInstance,
    releaseLease,
    playbackManager,
    startReplay,
    releaseReplay,
    binder,
    reconcile,
    instanceManager,
  };
}

describe("C26-A / F33: two-slot Butterchurn post-close usability & save/reopen", () => {
  it("keeps two-slot Butterchurn compatible across producer close, settings edits, and replacement replay via syncPaneBindings", async () => {
    const h = createFakeSyncHarness();
    const replayIdRef = { current: null as string | null };
    const secondaryReplayIdsRef = {
      current: {} as Record<string, string | null>,
    };
    const derivedOwnedLeasesRef = {
      current: {} as Record<string, OwnedDerivedLease | null>,
    };
    const errors: unknown[] = [];
    const sourceValue = "derived:tx:producer-orig|waveform_residual";
    const basePane: WorkspacePaneModel = {
      paneId: "pane-bc",
      title: "Butterchurn",
      pluginId: "butterchurn",
      pluginConfig: butterchurnPlugin.defaultConfig(),
      sourceValue,
      channelModeId: "AF7",
      secondarySlots: { right: { sourceValue, channelModeId: "AF8" } },
      loop: true,
      speed: 1,
      groupId: null,
    };

    const runSync = (
      pane: WorkspacePaneModel,
      inventory: VisualizationSourcesInventory,
    ) =>
      syncPaneBindings({
        descriptor: butterchurnPlugin,
        pane,
        binder: h.binder,
        api: h.api,
        clientId: "cli-1",
        inventory,
        playbackManager: h.playbackManager,
        markerChannel: null,
        instanceManager: h.instanceManager,
        replayIdRef,
        secondaryReplayIdsRef,
        derivedOwnedLeasesRef,
        isAlive: () => true,
        setIncompatibleError: (e) => {
          if (e) errors.push(e);
        },
        setMappingEntries: vi.fn(),
      });

    // Pass 1: Producer live.
    await runSync(
      basePane,
      makeBaseInventory([
        makeReplayOut("replay:prod-r1", "cap-1"),
        makeDeltaOut("tx:producer-orig", "replay:prod-r1", "producer"),
      ]),
    );
    expect(errors).toEqual([]);
    expect(h.createTransformInstance).toHaveBeenCalledTimes(1);
    expect(replayIdRef.current).toBe("pb-1");

    // Pass 2: Producer closed + inventory refreshed + channel/settings edited.
    const invDetached = makeBaseInventory([
      makeReplayOut("replay:bc-r1", "cap-1"),
      makeDeltaOut("tx:bc-owned-1", "replay:bc-r1", "bc-owned"),
    ]);
    const editedPane: WorkspacePaneModel = {
      ...basePane,
      channelModeId: "AF8",
      pluginConfig: {
        ...basePane.pluginConfig,
        presetName: "edited-post-close",
      },
    };
    const planAfterClose = evaluatePaneClockPlan(
      editedPane,
      butterchurnPlugin.userInputSlots,
      invDetached,
      derivedOwnedLeasesRef.current,
    );
    expect(planAfterClose.compatible).toBe(true);
    expect(planAfterClose.error).toBeNull();
    expect(planAfterClose.uniqueCaptureIds).toEqual(["cap-1"]);

    await runSync(editedPane, invDetached);
    expect(errors).toEqual([]);
    expect(h.createTransformInstance).toHaveBeenCalledTimes(1);
    expect(h.releaseLease).not.toHaveBeenCalled();
    expect(h.releaseReplay).not.toHaveBeenCalled();

    // Pass 3: Replay replacement (window/group/offset=2.5) -> exact replay args + reconstructed tx:bc-owned-2.
    await runSync(
      {
        ...editedPane,
        startSeconds: 5,
        endSeconds: 15,
        groupId: "grp-new",
        memberOffsetSec: 2.5,
        secondarySlots: {
          right: {
            sourceValue,
            channelModeId: "AF8",
            startSeconds: 5,
            endSeconds: 15,
            groupId: "grp-new",
            memberOffsetSec: 2.5,
          },
        },
      },
      invDetached,
    );
    expect(errors).toEqual([]);
    expect(h.startReplay).toHaveBeenLastCalledWith(
      expect.objectContaining({
        captureId: "cap-1",
        startSeconds: 5,
        endSeconds: 15,
        groupId: "grp-new",
        memberOffsetSec: 2.5,
      }),
    );
    expect(captureToBackendCommandSec(10, 2.5)).toBe(7.5);
    expect(h.createTransformInstance).toHaveBeenCalledTimes(2);
    const secondCall = h.createTransformInstance.mock.calls[1][0] as {
      transform_id: string;
      params: Record<string, unknown>;
      input_bindings: Record<string, { stream_output_key: string }>;
    };
    expect(secondCall.transform_id).toBe("dual_delta");
    expect(secondCall.params).toEqual({
      baseline_policy: "paired_window",
      window_samples: 256,
    });
    expect(secondCall.input_bindings.slotA.stream_output_key).toBe(
      "replay:bc-r2",
    );
    expect(secondCall.input_bindings.slotB.stream_output_key).toBe(
      "replay:bc-r2",
    );
    expect(h.releaseLease).toHaveBeenCalledWith("lease-tx-1");
    expect(h.reconcile).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ streamOutputKey: "tx:bc-owned-2" }),
      ]),
      expect.anything(),
    );

    // Pass 4 (C27-B): Explicitly clearing memberOffsetSec to 0 while upstream replay has 2.5
    // MUST override back to 0, request replacement replay with memberOffsetSec: 0, and rewire transform.
    const invWithOffset25 = makeBaseInventory([
      {
        ...makeReplayOut("replay:bc-r2", "cap-1"),
        start_seconds: 5,
        end_seconds: 15,
        member_offset_sec: 2.5,
      },
      makeDeltaOut("tx:bc-owned-2", "replay:bc-r2", "bc-owned-2"),
    ]);
    await runSync(
      {
        ...editedPane,
        startSeconds: 5,
        endSeconds: 15,
        groupId: "grp-new",
        memberOffsetSec: 0,
        secondarySlots: {
          right: {
            sourceValue,
            channelModeId: "AF8",
            startSeconds: 5,
            endSeconds: 15,
            groupId: "grp-new",
            memberOffsetSec: 0,
          },
        },
      },
      invWithOffset25,
    );
    expect(errors).toEqual([]);
    expect(h.startReplay).toHaveBeenLastCalledWith(
      expect.objectContaining({
        captureId: "cap-1",
        startSeconds: 5,
        endSeconds: 15,
        groupId: "grp-new",
        memberOffsetSec: 0,
      }),
    );
    expect(h.createTransformInstance).toHaveBeenCalledTimes(3);
    expect(h.releaseLease).toHaveBeenCalledWith("lease-tx-2");

    // Final zero-resource cleanup.
    await commitProvisionalDerivedLeases(
      h.api,
      derivedOwnedLeasesRef,
      createProvisionalDerivedTracker(),
    );
    expect(h.releaseLease).toHaveBeenCalledWith("lease-tx-3");
    expect(Object.keys(derivedOwnedLeasesRef.current)).toEqual([]);
  });
});

describe("C26-A & C27-B: detached Save/Reopen and UD-02 negative control", () => {
  it("preserves detached derived graph through Save/Reopen and keeps UD-02 unmappable_upstream_timing active when truly unmapped", () => {
    const invLive = makeBaseInventory([
      makeReplayOut("replay:prod-r1", "cap-1"),
      makeDeltaOut("tx:producer-orig", "replay:prod-r1", "producer"),
    ]);
    const sourceValue = "derived:tx:producer-orig|signed_spectral_delta";
    const snap = snapshotLogicalTransformGraph(sourceValue, invLive);
    expect(snap?.logicalTransforms[0].transformId).toBe("dual_delta");
    expect(snap?.logicalSources[0].captureId).toBe("cap-1");

    const detachedPane: WorkspacePaneModel = {
      paneId: "pane-spec",
      title: "Spectrogram",
      pluginId: "scientific-spectrogram",
      pluginConfig: spectrogramPlugin.defaultConfig(),
      sourceValue,
      channelModeId: "ALL",
      loop: true,
      speed: 1,
      groupId: "grp-saved",
      startSeconds: 5,
      endSeconds: 15,
      memberOffsetSec: 2.5,
      logicalTransformGraph: snap,
    };

    const invAfterClose = makeBaseInventory([]);
    const spec = buildExperimentSpec(
      "Detached Save",
      "Post-close save",
      [detachedPane],
      {},
      invAfterClose,
    );
    expect(spec.logicalTransforms).toHaveLength(1);
    expect(spec.logicalTransforms[0].transformId).toBe("dual_delta");
    expect(spec.logicalSources[0].captureId).toBe("cap-1");
    expect(spec.logicalSources[0].startSeconds).toBe(5);
    expect(spec.logicalSources[0].endSeconds).toBe(15);
    expect(spec.logicalPlaybackGroups[0].logicalGroupId).toBe("grp-saved");
    expect(spec.logicalPlaybackGroups[0].members[0].memberOffsetSec).toBe(2.5);

    const reopened = reconstructPanesFromExperiment(
      {
        id: "exp-detached-1",
        createdAt: "2026-12-08T00:00:00Z",
        updatedAt: "2026-12-08T00:00:00Z",
        spec,
        missingCaptureIds: [],
        markerDriftWarnings: [],
        unsupportedSchemaVersion: false,
      },
      invAfterClose,
    );
    expect(reopened).toHaveLength(1);
    expect(
      reopened[0].logicalTransformGraph?.logicalTransforms[0].transformId,
    ).toBe("dual_delta");
    expect(reopened[0].startSeconds).toBe(5);
    expect(reopened[0].endSeconds).toBe(15);
    expect(reopened[0].groupId).toBe("grp-saved");
    expect(reopened[0].memberOffsetSec).toBe(2.5);

    // UD-02 negative control: truly unmapped two-slot derived pane still fails.
    const badPlan = evaluatePaneClockPlan(
      {
        paneId: "pane-unmapped",
        title: "Butterchurn",
        pluginId: "butterchurn",
        pluginConfig: butterchurnPlugin.defaultConfig(),
        sourceValue,
        channelModeId: "AF7",
        secondarySlots: { right: { sourceValue, channelModeId: "AF8" } },
        loop: true,
        speed: 1,
        groupId: null,
        logicalTransformGraph: null,
      },
      butterchurnPlugin.userInputSlots,
      invAfterClose,
      {},
    );
    expect(badPlan.compatible).toBe(false);
    expect(badPlan.error?.code).toBe("unmappable_upstream_timing");
  });
});
