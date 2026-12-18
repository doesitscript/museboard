/**
 * Pure Route A closure adapter for stock `Zylot - Star Ornament`
 * (butterchurn-presets@2.4.7).
 *
 * Drives 4 custom shapes (central 3-sided star + 3 additive satellites) and
 * per-vertex pixel_eqs cleanly from host StarOrnamentProperties while muting
 * baseVals.warp and baseVals.wave_a.
 */

import type { StarOrnamentProperties, StockPresetRecord } from "../types";

interface MutablePresetShape {
  readonly baseVals?: Readonly<Record<string, unknown>>;
  init_eqs?: (a: Record<string, number>) => Record<string, number>;
  frame_eqs?: (a: Record<string, number>) => Record<string, number>;
}

interface MutableStarPreset {
  baseVals: Record<string, unknown>;
  init_eqs: (a: Record<string, number>) => Record<string, number>;
  frame_eqs: (a: Record<string, number>) => Record<string, number>;
  pixel_eqs: (a: Record<string, number>) => Record<string, number>;
  shapes: MutablePresetShape[];
  [key: string]: unknown;
}

function applyRootFrame(
  a: Record<string, number>,
  props: StarOrnamentProperties,
): Record<string, number> {
  a.q1 = props.centerShiftX;
  a.q2 = props.centerShiftY;
  a.q3 = props.vertexRot;
  a.q4 = props.vertexZoomDelta;
  a.decay = 0.97;
  a.warp = 0;
  return a;
}

function applyCenterShape(
  a: Record<string, number>,
  props: StarOrnamentProperties,
): Record<string, number> {
  a.x = 0.5 + props.centerShiftX;
  a.y = 0.5 + props.centerShiftY;
  a.rad = props.shapeRad;
  a.ang = props.orbitAngle;
  a.r = props.r1;
  a.g = props.g1;
  a.b = props.b1;
  a.r2 = props.r2;
  a.g2 = props.g2;
  a.b2 = props.b2;
  a.a = 1.0;
  a.a2 = 1.0;
  a.border_a = props.borderAlpha;
  return a;
}

function applySatelliteShape(
  a: Record<string, number>,
  props: StarOrnamentProperties,
  phaseOffset: number,
): Record<string, number> {
  const angle = props.orbitAngle + phaseOffset;
  a.x = 0.5 + props.centerShiftX + props.orbitRadius * Math.sin(angle);
  a.y = 0.5 + props.centerShiftY + props.orbitRadius * Math.cos(angle);
  a.rad = props.satRad;
  a.r = props.r1;
  a.g = props.g1;
  a.b = props.b1;
  a.r2 = props.r2;
  a.g2 = props.g2;
  a.b2 = props.b2;
  return a;
}

export function buildAdaptedStarOrnamentPreset(
  rawStarPreset: StockPresetRecord,
  getCurrentProps: () => StarOrnamentProperties,
): StockPresetRecord {
  const cloned = JSON.parse(JSON.stringify(rawStarPreset)) as MutableStarPreset;
  cloned.baseVals = {
    ...cloned.baseVals,
    warp: 0,
    wave_a: 0,
    decay: 0.97,
  };

  cloned.init_eqs = (a) => applyRootFrame(a, getCurrentProps());
  cloned.frame_eqs = (a) => applyRootFrame(a, getCurrentProps());
  cloned.pixel_eqs = (a) => {
    const rad = a.rad || 0;
    a.zoom = 1.0 + (a.q4 || 0) * (1.0 - Math.min(1.0, rad));
    a.rot = a.q3 || 0;
    return a;
  };

  const centerShape = cloned.shapes.at(0);
  if (!centerShape || centerShape.baseVals?.enabled === 0) {
    throw new Error("Expected Zylot - Star Ornament shape 0 to be enabled");
  }
  centerShape.init_eqs = (a) => applyCenterShape(a, getCurrentProps());
  centerShape.frame_eqs = (a) => applyCenterShape(a, getCurrentProps());

  const phaseOffsets = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  for (let i = 1; i <= 3; i += 1) {
    const sat = cloned.shapes.at(i);
    if (!sat || sat.baseVals?.enabled === 0) {
      throw new Error(
        `Expected Zylot - Star Ornament shape ${String(i)} to be enabled`,
      );
    }
    const offset = phaseOffsets[i - 1];
    sat.init_eqs = (a) => applySatelliteShape(a, getCurrentProps(), offset);
    sat.frame_eqs = (a) => applySatelliteShape(a, getCurrentProps(), offset);
  }

  return cloned;
}
