// @vitest-environment jsdom
/**
 * Deterministic C28-A & C28-B / F34 multi-pane detached Save/Reopen regressions:
 * - Single-pane control,
 * - Two panes with different captures (both local src-1/tx-1),
 * - Two panes with same capture & independent windows/groups (both pane orders),
 * - Two panes with same capture/window & independent groups/offsets (2.5 vs 0),
 * - Nested derived DAG alongside an unrelated capture pane,
 * - Positive intentional-sharing control for genuinely identical graphs.
 */

import { describe, expect, it } from "vitest";
import type {
  ActiveOutputInventory,
  ExperimentSpec,
  VisualizationSourcesInventory,
} from "./contracts";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "./experiment-serializer";
import { snapshotLogicalTransformGraph } from "./experiment-snapshot-helpers";
import { evaluatePaneClockPlan } from "./pane-clock-policy";
import { waveformPlugin } from "./plugins/scientific/waveform";

function makeReplay(key: string, captureId: string): ActiveOutputInventory {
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
    end_seconds: 60,
    speed: 1,
    loop: true,
    member_offset_sec: 0,
  };
}

function makeDeltaOut(key: string, replayKey: string): ActiveOutputInventory {
  return {
    stream_output_key: key,
    resource_kind: "transform",
    label: `dual_delta (${key})`,
    output_ids: { waveform_residual: "time_series" },
    units_by_output: { waveform_residual: "uV" },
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

function makeInventory(
  outputs: ActiveOutputInventory[],
): VisualizationSourcesInventory {
  return {
    live: null,
    captures: ["cap-1", "cap-2"].map((capture_id) => ({
      capture_id,
      mode: "synthetic",
      status: "completed",
      started_at: "2026-12-09T00:00:00Z",
      sample_count: 15360,
      elapsed_seconds: 60,
      marker_ranges: [],
    })),
    playback_groups: [],
    active_outputs: outputs,
  };
}

function makeDetachedPane(opts: {
  paneId: string;
  captureId: string;
  startSeconds: number;
  endSeconds: number;
  groupId: string | null;
  memberOffsetSec: number;
}): WorkspacePaneModel {
  const sourceValue = `derived:tx:${opts.paneId}-prod|waveform_residual`;
  const liveInv = makeInventory([
    makeReplay(`replay:${opts.paneId}`, opts.captureId),
    makeDeltaOut(`tx:${opts.paneId}-prod`, `replay:${opts.paneId}`),
  ]);
  const snap = snapshotLogicalTransformGraph(sourceValue, liveInv);
  return {
    paneId: opts.paneId,
    title: opts.paneId,
    pluginId: "scientific-waveform",
    pluginConfig: waveformPlugin.defaultConfig(),
    sourceValue,
    channelModeId: "AF7",
    loop: true,
    speed: 1,
    startSeconds: opts.startSeconds,
    endSeconds: opts.endSeconds,
    groupId: opts.groupId,
    memberOffsetSec: opts.memberOffsetSec,
    logicalTransformGraph: snap,
  };
}

function roundTrip(panes: readonly WorkspacePaneModel[]): {
  spec: ExperimentSpec;
  reopened: readonly WorkspacePaneModel[];
} {
  const detachedInv = makeInventory([]);
  const spec = buildExperimentSpec("F34 Multi", "", panes, {}, detachedInv);
  const reopened = reconstructPanesFromExperiment(
    {
      id: "exp-f34",
      createdAt: "2026-12-09T00:00:00Z",
      updatedAt: "2026-12-09T00:00:00Z",
      spec,
      missingCaptureIds: [],
      markerDriftWarnings: [],
      unsupportedSchemaVersion: false,
    },
    detachedInv,
  );
  return { spec, reopened };
}

describe("F34 / C28-A & C28-B: multi-pane detached Save/Reopen identity and reachable DAGs", () => {
  it("preserves distinct captures, distinct windows (both orders), and same-window independent groups/offsets", () => {
    const emptyInv = makeInventory([]);

    // 1. Different captures (both snapshots start at local src-1/tx-1).
    const diffCapA = makeDetachedPane({
      paneId: "A",
      captureId: "cap-1",
      startSeconds: 5,
      endSeconds: 15,
      groupId: "group-A",
      memberOffsetSec: 2.5,
    });
    const diffCapB = makeDetachedPane({
      paneId: "B",
      captureId: "cap-2",
      startSeconds: 5,
      endSeconds: 15,
      groupId: "group-B",
      memberOffsetSec: 0,
    });
    const dc = roundTrip([diffCapA, diffCapB]);
    expect(dc.spec.logicalSources).toHaveLength(2);
    expect(dc.spec.logicalTransforms).toHaveLength(2);
    expect(dc.spec.panes[0].userSlotRefs.signal?.logicalId).not.toBe(
      dc.spec.panes[1].userSlotRefs.signal?.logicalId,
    );
    const planDcA = evaluatePaneClockPlan(
      dc.reopened[0],
      waveformPlugin.userInputSlots,
      emptyInv,
    );
    const planDcB = evaluatePaneClockPlan(
      dc.reopened[1],
      waveformPlugin.userInputSlots,
      emptyInv,
    );
    expect(planDcA.compatible).toBe(true);
    expect(planDcA.uniqueCaptureIds).toEqual(["cap-1"]);
    expect(planDcA.captureClocks["cap-1"].memberOffsetSec).toBe(2.5);
    expect(planDcB.compatible).toBe(true);
    expect(planDcB.uniqueCaptureIds).toEqual(["cap-2"]);
    expect(dc.reopened[0].memberOffsetSec).toBe(2.5);
    expect(dc.reopened[1].memberOffsetSec).toBe(0);

    // 2. Same capture, independent windows/groups in BOTH pane orders.
    const winA = makeDetachedPane({
      paneId: "A",
      captureId: "cap-1",
      startSeconds: 5,
      endSeconds: 15,
      groupId: "group-A",
      memberOffsetSec: 2.5,
    });
    const winB = makeDetachedPane({
      paneId: "B",
      captureId: "cap-1",
      startSeconds: 20,
      endSeconds: 30,
      groupId: "group-B",
      memberOffsetSec: 0,
    });
    for (const pair of [
      [winA, winB],
      [winB, winA],
    ]) {
      const res = roundTrip(pair);
      expect(res.spec.logicalTransforms).toHaveLength(2);
      const rA = res.reopened.find((p) => p.paneId === "A");
      const rB = res.reopened.find((p) => p.paneId === "B");
      expect(rA).toBeDefined();
      expect(rB).toBeDefined();
      if (!rA || !rB) return;
      expect(rA.memberOffsetSec).toBe(2.5);
      expect(rB.memberOffsetSec).toBe(0);
      const pA = evaluatePaneClockPlan(
        rA,
        waveformPlugin.userInputSlots,
        emptyInv,
      );
      const pB = evaluatePaneClockPlan(
        rB,
        waveformPlugin.userInputSlots,
        emptyInv,
      );
      expect(pA.compatible).toBe(true);
      expect(pA.captureClocks["cap-1"].startSeconds).toBe(5);
      expect(pA.captureClocks["cap-1"].endSeconds).toBe(15);
      expect(pA.captureClocks["cap-1"].memberOffsetSec).toBe(2.5);
      expect(pB.compatible).toBe(true);
      expect(pB.captureClocks["cap-1"].startSeconds).toBe(20);
      expect(pB.captureClocks["cap-1"].endSeconds).toBe(30);
    }

    // 3. Same capture & same window [5,15], independent groups/offsets (2.5 vs 0).
    const sameWinB = makeDetachedPane({
      paneId: "B",
      captureId: "cap-1",
      startSeconds: 5,
      endSeconds: 15,
      groupId: "group-B",
      memberOffsetSec: 0,
    });
    const sw = roundTrip([winA, sameWinB]);
    expect(sw.spec.logicalSources).toHaveLength(2);
    expect(sw.spec.logicalTransforms).toHaveLength(2);
    expect(sw.reopened[0].groupId).toBe("group-A");
    expect(sw.reopened[0].memberOffsetSec).toBe(2.5);
    expect(sw.reopened[1].groupId).toBe("group-B");
    expect(sw.reopened[1].memberOffsetSec).toBe(0);
  });
});

describe("F34: nested DAG pruning and positive intentional-sharing control", () => {
  it("prunes nested DAGs from unrelated panes and preserves intentional sharing for genuinely identical graphs", () => {
    const emptyInv = makeInventory([]);

    // 4. Positive intentional-sharing control: genuinely identical capture/window/group/offset/params.
    const shared1 = makeDetachedPane({
      paneId: "S1",
      captureId: "cap-1",
      startSeconds: 5,
      endSeconds: 15,
      groupId: "group-shared",
      memberOffsetSec: 1.5,
    });
    const shared2 = makeDetachedPane({
      paneId: "S2",
      captureId: "cap-1",
      startSeconds: 5,
      endSeconds: 15,
      groupId: "group-shared",
      memberOffsetSec: 1.5,
    });
    const sharedRes = roundTrip([shared1, shared2]);
    expect(sharedRes.spec.logicalSources).toHaveLength(1);
    expect(sharedRes.spec.logicalTransforms).toHaveLength(1);
    expect(sharedRes.spec.panes[0].userSlotRefs.signal?.logicalId).toBe(
      sharedRes.spec.panes[1].userSlotRefs.signal?.logicalId,
    );

    // 5. Nested DAG (`tx:outer -> tx:inner -> cap-1`) alongside unrelated `cap-2` pane.
    const nestedInv = makeInventory([
      makeReplay("replay:c1", "cap-1"),
      {
        stream_output_key: "tx:inner",
        resource_kind: "transform",
        label: "inner",
        output_ids: { psd: "psd_spectrum" },
        units_by_output: { psd: "uV^2/Hz" },
        channels: ["AF7"],
        capture_id: null,
        transform_id: "welch_psd",
        transform_version: "1.0.0",
        transform_params: { window_samples: 256, hop_samples: 64 },
        input_bindings: {
          signal: {
            stream_output_key: "replay:c1",
            output_id: "raw",
            projection: {
              channels: ["AF7"],
              aggregationKind: "single_channel",
            },
          },
        },
      },
      {
        stream_output_key: "tx:outer",
        resource_kind: "transform",
        label: "outer",
        output_ids: { signed_spectral_delta: "signed_spectral_delta" },
        units_by_output: { signed_spectral_delta: "signed_uV^2/Hz" },
        channels: ["AF7"],
        capture_id: null,
        transform_id: "dual_delta",
        transform_version: "1.0.0",
        transform_params: { baseline_policy: "paired_window" },
        input_bindings: {
          slotA: {
            stream_output_key: "tx:inner",
            output_id: "psd",
            projection: {
              channels: ["AF7"],
              aggregationKind: "single_channel",
            },
          },
        },
      },
    ]);
    const nestedPane: WorkspacePaneModel = {
      paneId: "N",
      title: "Nested",
      pluginId: "scientific-waveform",
      pluginConfig: waveformPlugin.defaultConfig(),
      sourceValue: "derived:tx:outer|signed_spectral_delta",
      channelModeId: "AF7",
      loop: true,
      speed: 1,
      startSeconds: 2,
      endSeconds: 12,
      groupId: "grp-nested",
      memberOffsetSec: 1.25,
      logicalTransformGraph: snapshotLogicalTransformGraph(
        "derived:tx:outer|signed_spectral_delta",
        nestedInv,
      ),
    };
    const unrelatedPane = makeDetachedPane({
      paneId: "U",
      captureId: "cap-2",
      startSeconds: 0,
      endSeconds: 10,
      groupId: "grp-other",
      memberOffsetSec: 0,
    });
    const nestedRes = roundTrip([nestedPane, unrelatedPane]);
    const rNested = nestedRes.reopened.find((p) => p.paneId === "N");
    expect(rNested).toBeDefined();
    if (!rNested) return;
    expect(rNested.logicalTransformGraph?.logicalSources).toHaveLength(1);
    expect(rNested.logicalTransformGraph?.logicalSources[0].captureId).toBe(
      "cap-1",
    );
    expect(rNested.logicalTransformGraph?.logicalTransforms).toHaveLength(2);
    expect(rNested.memberOffsetSec).toBe(1.25);
    const nestedPlan = evaluatePaneClockPlan(
      rNested,
      waveformPlugin.userInputSlots,
      emptyInv,
    );
    expect(nestedPlan.compatible).toBe(true);
    expect(nestedPlan.uniqueCaptureIds).toEqual(["cap-1"]);
    expect(nestedPlan.captureClocks["cap-1"].memberOffsetSec).toBe(1.25);
  });
});
