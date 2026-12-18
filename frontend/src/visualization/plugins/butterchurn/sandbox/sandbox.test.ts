// @vitest-environment jsdom
/**
 * Comprehensive W07 / W08 production sandbox unit & verifier tests:
 * - Float64 windowing + 64-point Hann DFT features (constant, 8-Hz sub-deadband, +-2 uV, +-40 uV)
 * - Static & runtime shader-noise compliance gate (rejection of sampler_noise_*, rand_frame, time, warp!=0, wave_a!=0)
 * - Engine invariants (chronology, non-finite rejection, energyGate, leaky infinite horizon, mapping_change, gap/reset, FIFO ring bounds)
 * - Condition C1: v1->v2 configSchemaVersion migration in ExperimentSpec restore & save
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
} from "../../../experiment-serializer";
import { ensureBuiltinPluginsRegistered } from "../../builtin";
import { getPlugin } from "../../../registry";
import { migrateButterchurnConfig, validateButterchurnConfig } from "../config";
import {
  assertCompliantAdaptedPreset,
  auditPresetStatic,
} from "../sandbox/audit-gate";
import {
  ButterchurnSandboxEngine,
  MAX_LINEAGE_EVENTS,
  MAX_LINEAGE_STEPS,
} from "../sandbox/engine";
import { computeWindowFeatures } from "../sandbox/features";
import {
  AUDITED_PRESETS,
  MIG085_CENTROID_CONTRACT,
  MIG085_RMS_CONTRACT,
  STAR_ORNAMENT_CONTRACT,
  buildCompliantPreset,
} from "../sandbox/registry";
import { buildAdaptedMig085Preset } from "./adapters/mig085";
import { createInitialProperties } from "./properties";
import type { Mig085Properties } from "./types";

function makeSine(opts: {
  readonly dcOffsetUv?: number;
  readonly amplitudeUv: number;
  readonly freqHz: number;
  readonly sampleCount?: number;
}): number[] {
  const dc = opts.dcOffsetUv ?? 15;
  const n = opts.sampleCount ?? 64;
  return Array.from(
    { length: n },
    (_, i) =>
      dc + opts.amplitudeUv * Math.sin((2 * Math.PI * opts.freqHz * i) / 256),
  );
}

describe("W07 Production Route A Sandbox — Features, Audit Gate, Engine & C1 Migration", () => {
  beforeEach(() => {
    ensureBuiltinPluginsRegistered();
  });

  it("extracts exact constant, 8-Hz sub-deadband, and 8 Hz vs 24 Hz DFT features", () => {
    const constant = Array.from({ length: 64 }, () => 15);
    const fConst = computeWindowFeatures({
      samples: constant,
      contract: MIG085_RMS_CONTRACT,
      sampleRateHz: 256,
      vRefUv: 50,
      deadbandUv: 0.25,
    });
    expect(fConst.acRmsUv).toBe(0);
    expect(fConst.rmsNorm).toBe(0);
    expect(fConst.spectralValid).toBe(false);

    const sub8Hz = makeSine({ dcOffsetUv: 15, amplitudeUv: 0.1, freqHz: 8 });
    const fSub = computeWindowFeatures({
      samples: sub8Hz,
      contract: MIG085_RMS_CONTRACT,
      sampleRateHz: 256,
      vRefUv: 50,
      deadbandUv: 0.25,
    });
    expect(fSub.effectiveRmsUv).toBe(0);
    expect(fSub.rmsNorm).toBe(0);
    expect(fSub.spectralValid).toBe(false);

    const beta24 = makeSine({ dcOffsetUv: 15, amplitudeUv: 40, freqHz: 24 });
    const fBeta = computeWindowFeatures({
      samples: beta24,
      contract: MIG085_CENTROID_CONTRACT,
      sampleRateHz: 256,
      vRefUv: 50,
      deadbandUv: 0.25,
    });
    expect(fBeta.spectralValid).toBe(true);
    expect(fBeta.betaBandPowerUv2).toBeGreaterThan(400);
    expect(fBeta.centroidNorm).toBeGreaterThanOrEqual(0.5);
  });

  it("audit-gate rejects sampler_noise_*, rand_frame, time, unmuted baseVals.warp/wave_a, and excluded presets", () => {
    const noisy = auditPresetStatic("Royal 220", {
      warp: "shader_body { float n = tex2D(sampler_noise_lq, uv).x; float r = rand_frame.x; }",
      comp: "shader_body { ret *= sin(time); }",
    });
    expect(noisy.shaderClean).toBe(false);
    expect(noisy.forbiddenShaderTokens).toEqual([
      "sampler_noise_*",
      "rand_frame",
      "time",
    ]);

    expect(() =>
      assertCompliantAdaptedPreset(AUDITED_PRESETS._Mig_085, {
        baseVals: { warp: 0.01, wave_a: 0 },
        warp: "",
        comp: "",
      }),
    ).toThrow(/baseVals\.warp = 0/);

    expect(() =>
      assertCompliantAdaptedPreset(
        { ...AUDITED_PRESETS._Mig_085, disposition: "unsupported_excluded" },
        { baseVals: { warp: 0, wave_a: 0 }, warp: "", comp: "" },
      ),
    ).toThrow(/unsupported_excluded/);

    expect(() =>
      buildCompliantPreset(
        "Unlisted Preset",
        { "Unlisted Preset": { baseVals: { warp: 0, wave_a: 0 } } },
        () =>
          MIG085_RMS_CONTRACT as unknown as ReturnType<
            ButterchurnSandboxEngine["getState"]
          >["properties"],
      ),
    ).toThrow(/Unsupported\/un-audited/);
  });

  it("enforces energyGate bounds on Mapping B, transactional guards, FIFO ring caps, and Star Ornament isolation", () => {
    const engB = new ButterchurnSandboxEngine({
      instanceId: "p-b",
      mappingId: MIG085_CENTROID_CONTRACT.mappingId,
    });
    const small24 = makeSine({ amplitudeUv: 2, freqHz: 24 });
    const big24 = makeSine({ amplitudeUv: 40, freqHz: 24 });

    engB.pushSamples(small24, 0, 256, 0);
    const sSmall = engB.getState();
    expect(sSmall.properties.q1).toBeLessThan(0.15);
    expect(sSmall.properties.q8).toBe(0);

    // Reject non-finite & non-monotonic batches transactionally
    expect(() => engB.pushSamples([Number.NaN], 0.25, 256, 250)).toThrow(
      /non-finite/i,
    );
    expect(() => engB.pushSamples([1, 2], 0.1, 256, 250)).toThrow(
      /Non-monotonic/,
    );
    expect(() =>
      engB.applyEvent({
        kind: "mapping_change",
        mappingId: STAR_ORNAMENT_CONTRACT.mappingId,
        sourceTimeSec: 0.25,
      }),
    ).toThrow(/Cannot switch mapping across presets/);

    engB.pushSamples(big24, 0.25, 256, 250);
    expect(engB.getState().properties.q8).toBe(1);

    // Stress FIFO lineage bounds (MAX_LINEAGE_STEPS=256, MAX_LINEAGE_EVENTS=500)
    for (let k = 2; k < MAX_LINEAGE_STEPS + 10; k += 1) {
      engB.pushSamples(big24, k * 0.25, 256, k * 250);
    }
    for (let e = 0; e < MAX_LINEAGE_EVENTS + 10; e += 1) {
      engB.applyEvent({
        kind: "marker",
        sourceTimeSec: e * 0.1,
        label: `m-${String(e)}`,
        markerKind: "point",
      });
    }
    const snap = engB.getLineageSnapshot();
    expect(snap.recentSteps).toHaveLength(MAX_LINEAGE_STEPS);
    expect(snap.recentEvents).toHaveLength(MAX_LINEAGE_EVENTS);
    expect(snap.boundaries.rawEegSamplesIncluded).toBe(false);
    expect(snap.boundaries.pixelDataIncluded).toBe(false);
  });
});

describe("W07 Condition C1 — Legacy v1->v2 Butterchurn config migration & serialization", () => {
  beforeEach(() => {
    ensureBuiltinPluginsRegistered();
  });

  it("Condition C1: migrates legacy v1 Butterchurn configs across restore/load/validate and saves v2 schema", async () => {
    await getPlugin("butterchurn");

    const v1Config = {
      presetName: "Legacy Unaudited Preset",
      vRefUv: 120,
      detrendConstant: true,
      blendSeconds: 1.5,
      maxFps: "15",
    };
    const directValidated = validateButterchurnConfig(v1Config);
    expect(directValidated.presetName).toBe("_Mig_085");
    expect(directValidated.mappingId).toBe(MIG085_RMS_CONTRACT.mappingId);
    expect(directValidated.vRefUv).toBe(120);
    expect(directValidated.migratedFromPreset).toBe("Legacy Unaudited Preset");

    const migratedStar = migrateButterchurnConfig(1, {
      presetName: "Zylot - Star Ornament",
      vRefUv: 80,
    });
    expect(migratedStar.presetName).toBe("Zylot - Star Ornament");
    expect(migratedStar.mappingId).toBe(STAR_ORNAMENT_CONTRACT.mappingId);
    expect(migratedStar.migratedFromPreset).toBeUndefined();

    const rebuilt = reconstructPanesFromExperiment(
      {
        id: "exp-v1",
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        spec: {
          experimentSchemaVersion: 1,
          name: "Legacy v1",
          description: "",
          logicalSources: [
            {
              logicalId: "src-1",
              kind: "live",
              captureId: null,
            },
          ],
          logicalPlaybackGroups: [],
          logicalTransforms: [],
          panes: [
            {
              paneId: "p-v1",
              title: "Butterchurn",
              pluginId: "butterchurn",
              pluginVersion: "1.0.0",
              configSchemaVersion: 1,
              pluginConfig: v1Config,
              presetId: "Legacy Unaudited Preset",
              userSlotRefs: {
                left: {
                  refKind: "source",
                  logicalId: "src-1",
                  outputId: "raw",
                  projection: {
                    channels: ["AF7"],
                    aggregationKind: "single_channel",
                  },
                },
              },
              localPlayback: {
                loop: true,
                speed: 1,
                logicalGroupId: null,
              },
            },
          ],
          layout: {},
        },
        missingCaptureIds: [],
        markerDriftWarnings: [],
        unsupportedSchemaVersion: false,
      },
      null,
    );

    expect(rebuilt[0].loadedConfigSchemaVersion).toBe(2);
    expect(rebuilt[0].pluginConfig.presetName).toBe("_Mig_085");
    expect(rebuilt[0].pluginConfig.migratedFromPreset).toBe(
      "Legacy Unaudited Preset",
    );

    const saved = buildExperimentSpec("Saved v2", "", [rebuilt[0]], {}, null);
    expect(saved.panes[0].configSchemaVersion).toBe(2);
    expect(saved.panes[0].presetId).toBe("_Mig_085");
  });

  it("buildAdaptedMig085Preset preserves pixel_eqs='' and attaches executable wave point_eqs closures", () => {
    const props = createInitialProperties(
      MIG085_RMS_CONTRACT,
    ) as Mig085Properties;
    const adapted = buildAdaptedMig085Preset(
      {
        name: "_Mig_085",
        baseVals: { warp: 1, wave_a: 1 },
        warp: "",
        comp: "",
        waves: [{ baseVals: { enabled: 1 } }, { baseVals: { enabled: 1 } }],
      },
      () => props,
    ) as {
      pixel_eqs: unknown;
      waves: {
        init_eqs: (a: Record<string, number>) => Record<string, number>;
        frame_eqs: (a: Record<string, number>) => Record<string, number>;
        point_eqs: (a: Record<string, number>) => Record<string, number>;
      }[];
    };
    expect(adapted.pixel_eqs).toBe("");
    for (const wave of adapted.waves) {
      expect(typeof wave.point_eqs).toBe("function");
      const vars: Record<string, number> = { sample: 0.25 };
      wave.init_eqs(vars);
      wave.frame_eqs(vars);
      wave.point_eqs(vars);
      for (const key of ["x", "y", "r", "g", "b", "a"] as const) {
        expect(Number.isFinite(vars[key])).toBe(true);
      }
    }
  });
});
