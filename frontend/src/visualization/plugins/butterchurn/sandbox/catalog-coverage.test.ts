// @vitest-environment node
/**
 * W09 full 100-preset catalog audit & expanded Route A compliance regressions:
 * - Verifies all 100 stock presets in butterchurn-presets@2.4.7 against audit-gate.ts
 *   and confirms exact disposition counts match CATALOG-AUDIT.json.
 * - Verifies all 6 compliant_closure_adapted presets build, pass audit-gate.ts,
 *   and execute init_eqs/frame_eqs/pixel_eqs/shapes/waves with finite outputs.
 * - Verifies constant/small/positive-control separation, cross-instance isolation,
 *   and fail-closed rejection of unsupported_excluded presets.
 */

import fs from "node:fs";
import path from "node:path";
import butterchurnPresets from "butterchurn-presets";
import { describe, expect, it } from "vitest";
import { auditPresetStatic } from "./audit-gate";
import { ButterchurnSandboxEngine } from "./engine";
import {
  AUDITED_PRESETS,
  AUDITED_PRESET_NAMES,
  MIG049_CONTRACT,
  SMASHING_FRACTALS_CONTRACT,
  TRUE_VISIONARY_CONTRACT,
  WILD_VORT_CONTRACT,
  buildCompliantPreset,
  isAuditedPreset,
} from "./registry";
import type { ArchetypePresetProperties, StockPresetRecord } from "./types";

interface CatalogAuditJson {
  readonly summary: {
    readonly totalPresets: number;
    readonly cleanShaderPresets: number;
    readonly shaderBlockedPresets: number;
    readonly byDisposition: {
      readonly compliant_closure_adapted: number;
      readonly shader_adapted_with_provenance: number;
      readonly unsupported_excluded: number;
    };
    readonly excludedBreakdown: {
      readonly shader_noise_rand_or_time: number;
      readonly clean_shader_unadapted_equations: number;
    };
  };
  readonly presets: readonly {
    readonly presetName: string;
    readonly disposition: string;
    readonly shaderClean: boolean;
  }[];
}

interface ExecutablePreset {
  baseVals: Record<string, unknown>;
  init_eqs: (a: Record<string, number>) => Record<string, number>;
  frame_eqs: (a: Record<string, number>) => Record<string, number>;
  pixel_eqs: ((a: Record<string, number>) => Record<string, number>) | "";
  shapes: {
    baseVals?: { enabled?: number };
    init_eqs?: (a: Record<string, number>) => Record<string, number>;
    frame_eqs?: (a: Record<string, number>) => Record<string, number>;
  }[];
  waves: {
    baseVals?: { enabled?: number };
    init_eqs?: (a: Record<string, number>) => Record<string, number>;
    frame_eqs?: (a: Record<string, number>) => Record<string, number>;
    point_eqs?: ((a: Record<string, number>) => Record<string, number>) | "";
  }[];
}

function makeSine64(amplitudeUv: number, freqHz = 10): number[] {
  return Array.from(
    { length: 64 },
    (_, i) => amplitudeUv * Math.sin((2 * Math.PI * freqHz * i) / 256),
  );
}

function assertAllFinite(vars: Record<string, number>): void {
  for (const val of Object.values(vars)) {
    expect(Number.isFinite(val)).toBe(true);
  }
}

function assertAdaptedPresetExecutesFinitely(adapted: ExecutablePreset): void {
  expect(adapted.baseVals.warp).toBe(0);
  expect(adapted.baseVals.wave_a).toBe(0);

  const frameVars: Record<string, number> = { rad: 0.4, ang: 0.7 };
  adapted.init_eqs(frameVars);
  adapted.frame_eqs(frameVars);
  if (typeof adapted.pixel_eqs === "function") {
    adapted.pixel_eqs(frameVars);
  }
  assertAllFinite(frameVars);

  for (const sh of adapted.shapes) {
    if (!sh.baseVals?.enabled) continue;
    expect(typeof sh.init_eqs).toBe("function");
    expect(typeof sh.frame_eqs).toBe("function");
    const sv: Record<string, number> = {};
    sh.init_eqs?.(sv);
    sh.frame_eqs?.(sv);
    assertAllFinite(sv);
  }

  for (const wv of adapted.waves) {
    if (!wv.baseVals?.enabled) continue;
    expect(typeof wv.init_eqs).toBe("function");
    expect(typeof wv.frame_eqs).toBe("function");
    expect(typeof wv.point_eqs).toBe("function");
    const wvVars: Record<string, number> = { sample: 0.35 };
    wv.init_eqs?.(wvVars);
    wv.frame_eqs?.(wvVars);
    if (typeof wv.point_eqs === "function") {
      wv.point_eqs(wvVars);
    }
    assertAllFinite(wvVars);
  }
}

describe("W09 100-preset catalog audit and disposition parity", () => {
  it("audits all 100 butterchurn-presets@2.4.7 entries and matches CATALOG-AUDIT.json counts", () => {
    const rawPresets = butterchurnPresets.getPresets() as Readonly<
      Record<string, StockPresetRecord>
    >;
    const allNames = Object.keys(rawPresets);
    expect(allNames).toHaveLength(100);

    let cleanCount = 0;
    let blockedCount = 0;
    for (const name of allNames) {
      const res = auditPresetStatic(name, rawPresets[name]);
      if (res.shaderClean) {
        cleanCount += 1;
      } else {
        blockedCount += 1;
      }
    }
    expect(cleanCount).toBe(47);
    expect(blockedCount).toBe(53);
    expect(AUDITED_PRESET_NAMES).toHaveLength(6);

    const auditPath = path.resolve(
      __dirname,
      "../../../../../../docs/plans/2026-12-16--doe-104-butterchurn-eeg-mappings/CATALOG-AUDIT.json",
    );
    const catalogJson = JSON.parse(
      fs.readFileSync(auditPath, "utf8"),
    ) as CatalogAuditJson;

    expect(catalogJson.presets).toHaveLength(100);
    expect(catalogJson.summary.totalPresets).toBe(100);
    expect(catalogJson.summary.cleanShaderPresets).toBe(cleanCount);
    expect(catalogJson.summary.shaderBlockedPresets).toBe(blockedCount);
    expect(catalogJson.summary.byDisposition.compliant_closure_adapted).toBe(
      AUDITED_PRESET_NAMES.length,
    );
    expect(
      catalogJson.summary.byDisposition.shader_adapted_with_provenance,
    ).toBe(0);
    expect(catalogJson.summary.byDisposition.unsupported_excluded).toBe(94);
    expect(
      catalogJson.summary.excludedBreakdown.shader_noise_rand_or_time +
        catalogJson.summary.excludedBreakdown.clean_shader_unadapted_equations,
    ).toBe(94);

    for (const entry of catalogJson.presets) {
      const isCompliant = entry.disposition === "compliant_closure_adapted";
      expect(isAuditedPreset(entry.presetName)).toBe(isCompliant);
      expect(!isCompliant || entry.shaderClean).toBe(true);
    }
  });

  it("rejects both shader-blocked and clean-shader-unadapted excluded presets fail-closed", () => {
    const rawPresets = butterchurnPresets.getPresets() as Readonly<
      Record<string, StockPresetRecord>
    >;
    const engine = new ButterchurnSandboxEngine({ instanceId: "neg-excl" });
    const getProps = () => engine.getState().properties;

    expect(isAuditedPreset("$$$ Royal - Mashup (220)")).toBe(false);
    expect(() =>
      buildCompliantPreset("$$$ Royal - Mashup (220)", rawPresets, getProps),
    ).toThrow(/Unsupported\/un-audited/);

    expect(
      auditPresetStatic(
        "Aderrasi - Potion of Spirits",
        rawPresets["Aderrasi - Potion of Spirits"],
      ).shaderClean,
    ).toBe(true);
    expect(isAuditedPreset("Aderrasi - Potion of Spirits")).toBe(false);
    expect(() =>
      buildCompliantPreset(
        "Aderrasi - Potion of Spirits",
        rawPresets,
        getProps,
      ),
    ).toThrow(/Unsupported\/un-audited/);
  });
});

describe("W09 expanded Route A preset adapters — execution, bounds, and isolation", () => {
  const newContracts = [
    WILD_VORT_CONTRACT,
    MIG049_CONTRACT,
    TRUE_VISIONARY_CONTRACT,
    SMASHING_FRACTALS_CONTRACT,
  ];

  it("builds and executes all 6 audited presets against real butterchurn-presets@2.4.7 with finite outputs", () => {
    const rawPresets = butterchurnPresets.getPresets() as Readonly<
      Record<string, StockPresetRecord>
    >;
    expect(AUDITED_PRESET_NAMES).toHaveLength(6);

    for (const presetName of AUDITED_PRESET_NAMES) {
      const rec = AUDITED_PRESETS[presetName];
      const engine = new ButterchurnSandboxEngine({
        instanceId: `exec-${presetName}`,
        mappingId: rec.defaultMappingId,
      });
      engine.pushSamples(makeSine64(40, 10), 0, 256, 100);
      const adapted = buildCompliantPreset(
        presetName,
        rawPresets,
        () => engine.getState().properties,
      ) as unknown as ExecutablePreset;
      assertAdaptedPresetExecutesFinitely(adapted);
    }
  });

  it("enforces zero-input quiescence, small-input bounds, positive-control separation, and isolation across all 4 new presets", () => {
    for (const contract of newContracts) {
      const zeroEng = new ButterchurnSandboxEngine({
        instanceId: `zero-${contract.mappingId}`,
        mappingId: contract.mappingId,
      });
      const smallEng = new ButterchurnSandboxEngine({
        instanceId: `small-${contract.mappingId}`,
        mappingId: contract.mappingId,
      });
      const largeEng = new ButterchurnSandboxEngine({
        instanceId: `large-${contract.mappingId}`,
        mappingId: contract.mappingId,
      });

      zeroEng.pushSamples(new Array<number>(64).fill(0), 0, 256, 100);
      smallEng.pushSamples(makeSine64(2, 10), 0, 256, 100);
      largeEng.pushSamples(makeSine64(40, 10), 0, 256, 100);

      const pZero = zeroEng.getState().properties as ArchetypePresetProperties;
      const pSmall = smallEng.getState()
        .properties as ArchetypePresetProperties;
      const pLarge = largeEng.getState()
        .properties as ArchetypePresetProperties;

      expect(pZero.phase).toBe(0);
      expect(pSmall.phase).toBeGreaterThan(0);
      expect(pLarge.phase).toBeGreaterThan(pSmall.phase * 5);
      expect(pLarge.primaryRad).toBeGreaterThan(pSmall.primaryRad);

      largeEng.pushSamples(makeSine64(40, 20), 0.25, 256, 200);
      expect(
        (zeroEng.getState().properties as ArchetypePresetProperties).phase,
      ).toBe(0);
    }
  });
});
