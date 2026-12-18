/**
 * Pure TypeScript Route A closure adapters for W09 expanded compliant presets:
 * - `Goody - The Wild Vort` (mirrored vortex shaders + 20-sided shape + angular pixel_eqs)
 * - `_Mig_049` (painterly blur-edge shaders + 3 custom shapes)
 * - `Zylot - True Visionary (Final Mix)` (custom shaders + custom spiral wave + radial pixel_eqs)
 * - `Flexi - smashing fractals [acid etching mix]` (acid-etching shaders + 3 concentric shapes)
 *
 * All four pass audit-gate.ts with 0 forbidden shader tokens, baseVals.warp = 0,
 * baseVals.wave_a = 0, and deterministic host-driven closures (zero Math.random()/time).
 */

import type { ArchetypePresetProperties, StockPresetRecord } from "../types";

interface MutableShape {
  readonly baseVals?: Readonly<Record<string, unknown>>;
  init_eqs?: (a: Record<string, number>) => Record<string, number>;
  frame_eqs?: (a: Record<string, number>) => Record<string, number>;
}

interface MutableWave {
  readonly baseVals?: Readonly<Record<string, unknown>>;
  init_eqs?: (a: Record<string, number>) => Record<string, number>;
  frame_eqs?: (a: Record<string, number>) => Record<string, number>;
  point_eqs?: ((a: Record<string, number>) => Record<string, number>) | "";
}

interface MutablePreset {
  baseVals: Record<string, unknown>;
  init_eqs: (a: Record<string, number>) => Record<string, number>;
  frame_eqs: (a: Record<string, number>) => Record<string, number>;
  pixel_eqs?: ((a: Record<string, number>) => Record<string, number>) | "";
  shapes: MutableShape[];
  waves: MutableWave[];
  [key: string]: unknown;
}

function clonePresetBase(
  raw: StockPresetRecord,
  extraBaseVals: Readonly<Record<string, unknown>> = {},
): MutablePreset {
  const cloned = JSON.parse(JSON.stringify(raw)) as MutablePreset;
  cloned.baseVals = {
    ...cloned.baseVals,
    warp: 0,
    wave_a: 0,
    ...extraBaseVals,
  };
  return cloned;
}

function applyShapeColors(
  a: Record<string, number>,
  props: ArchetypePresetProperties,
): void {
  a.r = props.r1;
  a.g = props.g1;
  a.b = props.b1;
  a.r2 = props.r2;
  a.g2 = props.g2;
  a.b2 = props.b2;
  a.a = 1.0;
  a.a2 = 0.85;
}

export function buildAdaptedWildVortPreset(
  rawPreset: StockPresetRecord,
  getCurrentProps: () => ArchetypePresetProperties,
): StockPresetRecord {
  const cloned = clonePresetBase(rawPreset);
  const applyRoot = (a: Record<string, number>) => {
    const props = getCurrentProps();
    a.q1 = props.phase;
    a.q3 = props.vertexRot;
    a.zoom = props.zoom;
    a.warp = 0;
    return a;
  };
  cloned.init_eqs = applyRoot;
  cloned.frame_eqs = applyRoot;
  cloned.pixel_eqs = (a) => {
    a.rot = a.q3 * Math.sin(3 * a.ang + a.q1);
    return a;
  };

  const shape0 = cloned.shapes.at(0);
  if (!shape0 || shape0.baseVals?.enabled === 0) {
    throw new Error("Expected Goody - The Wild Vort shape 0 to be enabled");
  }
  const applyCore = (a: Record<string, number>) => {
    const props = getCurrentProps();
    a.x = 0.5 + props.shiftX;
    a.y = 0.5 + props.shiftY;
    a.rad = props.primaryRad;
    a.ang = props.phase;
    applyShapeColors(a, props);
    return a;
  };
  shape0.init_eqs = applyCore;
  shape0.frame_eqs = applyCore;
  return cloned;
}

function makeZoomRotRootEqs(
  getCurrentProps: () => ArchetypePresetProperties,
): (a: Record<string, number>) => Record<string, number> {
  return (a: Record<string, number>) => {
    const props = getCurrentProps();
    a.zoom = props.zoom;
    a.rot = props.vertexRot;
    a.warp = 0;
    return a;
  };
}

export function buildAdaptedMig049Preset(
  rawPreset: StockPresetRecord,
  getCurrentProps: () => ArchetypePresetProperties,
): StockPresetRecord {
  const cloned = clonePresetBase(rawPreset);
  cloned.pixel_eqs = "";
  const applyRoot = makeZoomRotRootEqs(getCurrentProps);
  cloned.init_eqs = applyRoot;
  cloned.frame_eqs = applyRoot;

  for (let i = 0; i < 3; i += 1) {
    const shape = cloned.shapes.at(i);
    if (!shape || shape.baseVals?.enabled === 0) {
      throw new Error(`Expected _Mig_049 shape ${String(i)} to be enabled`);
    }
    const offset = (i * 2 * Math.PI) / 3;
    const applyShape = (a: Record<string, number>) => {
      const props = getCurrentProps();
      const orbit = i === 2 ? 0 : 0.08 + 0.08 * props.secondaryRad;
      a.x = 0.5 + props.shiftX + orbit * Math.cos(props.phase + offset);
      a.y = 0.5 + props.shiftY + orbit * Math.sin(props.phase + offset);
      a.rad = i === 2 ? props.secondaryRad : props.primaryRad;
      a.ang = props.phase + offset;
      applyShapeColors(a, props);
      return a;
    };
    shape.init_eqs = applyShape;
    shape.frame_eqs = applyShape;
  }
  return cloned;
}

export function buildAdaptedTrueVisionaryPreset(
  rawPreset: StockPresetRecord,
  getCurrentProps: () => ArchetypePresetProperties,
): StockPresetRecord {
  const cloned = clonePresetBase(rawPreset);
  const applyRoot = (a: Record<string, number>) => {
    const props = getCurrentProps();
    a.q1 = props.phase;
    a.q2 = props.primaryRad;
    a.q3 = props.vertexRot;
    a.q4 = props.vertexZoomDelta;
    a.q5 = props.winding;
    a.zoom = props.zoom;
    a.warp = 0;
    return a;
  };
  cloned.init_eqs = applyRoot;
  cloned.frame_eqs = applyRoot;
  cloned.pixel_eqs = (a) => {
    a.zoom = 1 + a.q4 * a.rad;
    a.rot = a.q3 * a.rad;
    return a;
  };

  const wave0 = cloned.waves.at(0);
  if (!wave0 || wave0.baseVals?.enabled === 0) {
    throw new Error(
      "Expected Zylot - True Visionary (Final Mix) wave 0 to be enabled",
    );
  }
  const applyWave = (a: Record<string, number>) => {
    const props = getCurrentProps();
    a.q1 = props.phase;
    a.q2 = props.primaryRad;
    a.q5 = props.winding;
    a.t1 = props.r1;
    a.t2 = props.g1;
    a.t3 = props.b1;
    a.t4 = props.shiftX;
    a.t5 = props.shiftY;
    return a;
  };
  wave0.init_eqs = applyWave;
  wave0.frame_eqs = applyWave;
  wave0.point_eqs = (a) => {
    const theta = a.q5 * a.sample + a.q1;
    a.x = 0.5 + a.t4 + a.q2 * Math.sin(theta);
    a.y = 0.5 + a.t5 + a.q2 * Math.cos(theta);
    a.r = a.t1;
    a.g = a.t2;
    a.b = a.t3;
    a.a = 0.9;
    return a;
  };
  return cloned;
}

export function buildAdaptedSmashingFractalsPreset(
  rawPreset: StockPresetRecord,
  getCurrentProps: () => ArchetypePresetProperties,
): StockPresetRecord {
  const cloned = clonePresetBase(rawPreset);
  cloned.pixel_eqs = "";
  const applyRoot = makeZoomRotRootEqs(getCurrentProps);
  cloned.init_eqs = applyRoot;
  cloned.frame_eqs = applyRoot;

  const scales = [0.35, 0.72, 1.0];
  for (let i = 0; i < 3; i += 1) {
    const shape = cloned.shapes.at(i);
    if (!shape || shape.baseVals?.enabled === 0) {
      throw new Error(
        `Expected Flexi - smashing fractals shape ${String(i)} to be enabled`,
      );
    }
    const scale = scales[i];
    const applyRing = (a: Record<string, number>) => {
      const props = getCurrentProps();
      a.x = 0.5 + props.shiftX * (1 - 0.3 * i);
      a.y = 0.5 + props.shiftY * (1 - 0.3 * i);
      a.rad = props.primaryRad * scale;
      a.ang = props.phase * (i % 2 === 0 ? 1 : -1);
      applyShapeColors(a, props);
      return a;
    };
    shape.init_eqs = applyRing;
    shape.frame_eqs = applyRing;
  }
  return cloned;
}
