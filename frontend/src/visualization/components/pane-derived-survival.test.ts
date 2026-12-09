// @vitest-environment jsdom
/**
 * Deterministic C25-A / F33 regressions:
 * Verifies that when a consumer pane owns a reconstructed derived transform clone
 * (e.g. Spectrogram / Waveform / Butterchurn bound to a Dual Delta output) and the
 * original producer pane closes — removing the producer's original stream_output_key
 * from `/api/visualization/sources` — the consumer retains its owned transform lease
 * and capture replay across subsequent inventory refreshes and resyncs, then releases
 * all leases cleanly when switched away or disposed.
 */

import { describe, expect, it, vi } from "vitest";
import type {
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import {
  collectReconstructibleCaptureIds,
  commitProvisionalDerivedLeases,
  createProvisionalDerivedTracker,
  hasOwnedDerivedForSource,
  tryAcquirePaneOwnedDerived,
  type OwnedDerivedLease,
} from "./pane-derived-sync";

function makeInventory(
  includeProducer: boolean,
  ownedKey?: string,
): VisualizationSourcesInventory {
  const activeOutputs: VisualizationSourcesInventory["active_outputs"][number][] =
    [
      {
        stream_output_key: "replay:prod-r1",
        resource_kind: "replay",
        label: "Replay cap-1",
        output_ids: { raw: "time_series" },
        units_by_output: { raw: "uV" },
        channels: ["TP9", "AF7", "AF8", "TP10"],
        capture_id: "cap-1",
        transform_id: null,
        transform_version: null,
      },
    ];
  if (includeProducer) {
    activeOutputs.push({
      stream_output_key: "tx:producer-orig",
      resource_kind: "transform",
      label: "dual_delta@1.0.0 (producer)",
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
      transform_params: { baseline_policy: "paired_window" },
      input_bindings: {
        slotA: {
          stream_output_key: "replay:prod-r1",
          output_id: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
        slotB: {
          stream_output_key: "replay:prod-r1",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    });
  }
  if (ownedKey) {
    activeOutputs.push({
      stream_output_key: ownedKey,
      resource_kind: "transform",
      label: "dual_delta@1.0.0 (consumer-owned)",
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
      transform_params: { baseline_policy: "paired_window" },
      input_bindings: {
        slotA: {
          stream_output_key: "replay:consumer-r1",
          output_id: "raw",
          projection: { channels: ["AF7"], aggregationKind: "single_channel" },
        },
        slotB: {
          stream_output_key: "replay:consumer-r1",
          output_id: "raw",
          projection: { channels: ["AF8"], aggregationKind: "single_channel" },
        },
      },
    });
  }
  return {
    live: null,
    captures: [],
    playback_groups: [],
    active_outputs: activeOutputs,
  };
}

describe("C25-A / F33: consumer-owned derived survival after producer close", () => {
  it("retains owned transform and capture clocks across producer-close inventory refresh, then releases cleanly on teardown", async () => {
    const createTransformInstance = vi.fn().mockResolvedValue({
      instance_key: "inst-consumer-1",
      stream_output_key: "tx:consumer-owned-1",
      output_ids: [
        "waveform_residual",
        "signed_spectral_delta",
        "relational_metrics",
      ],
      stream_epoch: 0,
      lease_id: "lease-consumer-1",
    });
    const releaseLease = vi.fn().mockResolvedValue(undefined);
    const api = {
      createTransformInstance,
      releaseLease,
    } as unknown as VisualizationApi;

    const derivedOwnedLeasesRef: {
      current: Record<string, OwnedDerivedLease | null>;
    } = { current: {} };
    const captureBindings = new Map([
      [
        "cap-1",
        {
          slotId: "signal",
          sourceLabel: "Capture cap-1",
          streamOutputKey: "replay:consumer-r1",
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

    const sourceValue = "derived:tx:producer-orig|signed_spectral_delta";

    // Pass 1: Producer is alive; consumer reconstructs its own pane-owned clone.
    const invBefore = makeInventory(true);
    expect(
      collectReconstructibleCaptureIds(sourceValue, invBefore, {
        paneId: "pane-spec",
        derivedOwnedLeasesRef,
      }),
    ).toEqual(["cap-1"]);

    const tracker1 = createProvisionalDerivedTracker();
    const binding1 = await tryAcquirePaneOwnedDerived({
      api,
      clientId: "cli-1",
      paneId: "pane-spec",
      slotId: "signal",
      sourceValue,
      channelModeId: "all",
      inventory: invBefore,
      captureBindings,
      derivedOwnedLeasesRef,
      nodeMemo: new Map(),
      provisional: tracker1,
      isAlive: () => true,
    });
    await commitProvisionalDerivedLeases(api, derivedOwnedLeasesRef, tracker1);

    expect(binding1?.streamOutputKey).toBe("tx:consumer-owned-1");
    expect(binding1?.projection).toEqual({
      channels: ["AF8-AF7"],
      aggregationKind: "single_channel",
    });
    expect(createTransformInstance).toHaveBeenCalledTimes(1);
    expect(releaseLease).not.toHaveBeenCalled();

    // Pass 2: Producer closes and `tx:producer-orig` vanishes from inventory refresh!
    const invAfterProducerClose = makeInventory(false, "tx:consumer-owned-1");
    expect(
      hasOwnedDerivedForSource("pane-spec", sourceValue, derivedOwnedLeasesRef),
    ).toBe(true);
    expect(
      collectReconstructibleCaptureIds(sourceValue, invAfterProducerClose, {
        paneId: "pane-spec",
        derivedOwnedLeasesRef,
      }),
    ).toEqual(["cap-1"]);

    const tracker2 = createProvisionalDerivedTracker();
    const binding2 = await tryAcquirePaneOwnedDerived({
      api,
      clientId: "cli-1",
      paneId: "pane-spec",
      slotId: "signal",
      sourceValue,
      channelModeId: "all",
      inventory: invAfterProducerClose,
      captureBindings,
      derivedOwnedLeasesRef,
      nodeMemo: new Map(),
      provisional: tracker2,
      isAlive: () => true,
    });
    await commitProvisionalDerivedLeases(api, derivedOwnedLeasesRef, tracker2);

    // Consumer MUST keep its owned transform alive (0 extra creates, 0 releases!).
    expect(binding2?.streamOutputKey).toBe("tx:consumer-owned-1");
    expect(createTransformInstance).toHaveBeenCalledTimes(1);
    expect(releaseLease).not.toHaveBeenCalled();

    // Pass 3: Consumer switches away / closes -> empty tracker releases the owned lease cleanly.
    const tracker3 = createProvisionalDerivedTracker();
    await commitProvisionalDerivedLeases(api, derivedOwnedLeasesRef, tracker3);
    expect(releaseLease).toHaveBeenCalledTimes(1);
    expect(releaseLease).toHaveBeenCalledWith("lease-consumer-1");
    expect(Object.keys(derivedOwnedLeasesRef.current)).toHaveLength(0);
  });
});
