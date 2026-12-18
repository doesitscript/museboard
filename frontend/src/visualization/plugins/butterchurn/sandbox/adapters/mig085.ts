/**
 * Pure Route A closure adapter for stock `_Mig_085` (butterchurn-presets@2.4.7).
 *
 * Preserves custom warp/comp shaders and waves[0..1] geometry while mutes
 * baseVals.warp and baseVals.wave_a and binding q1, q8, zoom, t1..t6 strictly
 * to host SandboxProperties.
 */

import type { Mig085Properties, StockPresetRecord } from "../types";

interface MutablePresetWave {
  readonly baseVals?: Readonly<Record<string, unknown>>;
  init_eqs?: (a: Record<string, number>) => Record<string, number>;
  frame_eqs?: (a: Record<string, number>) => Record<string, number>;
  point_eqs?: ((a: Record<string, number>) => Record<string, number>) | "";
}

interface MutableMig085Preset {
  baseVals: Record<string, unknown>;
  init_eqs: (a: Record<string, number>) => Record<string, number>;
  frame_eqs: (a: Record<string, number>) => Record<string, number>;
  pixel_eqs?: ((a: Record<string, number>) => Record<string, number>) | "";
  waves: MutablePresetWave[];
  [key: string]: unknown;
}

function belowZeroOrOne(x: number, y: number): number {
  return x < y ? 1 : 0;
}

function equalZeroOrOne(x: number, y: number): number {
  return Math.abs(x - y) < 1e-5 ? 1 : 0;
}

function safeDiv(x: number, y: number): number {
  return y === 0 ? 0 : x / y;
}

function initWaveVars(
  a: Record<string, number>,
  props: Mig085Properties,
): Record<string, number> {
  a.n = 0;
  a.yq = 0;
  a.xp = 0;
  a.xs = 0;
  a.yp = 0;
  a.cosang = 0;
  a.r1 = 0;
  a.g2 = 0;
  a.xq = 0;
  a.flip = 0;
  a.ys = 0;
  a.zq = 0;
  a.phs = 0;
  a.r2 = 0;
  a.ang = 0;
  a.sinang = 0;
  a.tm = 0;
  a.b2 = 0;
  a.zp = 0;
  a.g1 = 0;
  a.b1 = 0;
  return applyWaveFrame(a, props);
}

/**
 * Verbatim TypeScript implementation of stock `_Mig_085` waves[0..1].point_eqs_str
 * (waves[1] flips and offsets initial `yp` via `invertY=true`).
 */
function evalMig085WavePointEqs(
  a: Record<string, number>,
  invertY: boolean,
): Record<string, number> {
  const sample = a.sample;
  a.n = 6.283 * sample;
  a.phs = 0.2 * -sample;
  a.tm = a.q1 + a.phs;
  const nextFlip = a.flip + 1;
  a.flip = nextFlip * belowZeroOrOne(nextFlip, 2);
  a.xp = 0;
  const baseYp = 0.1 * a.flip + 0.2 * (0.5 * Math.sin(a.tm) + 0.5);
  a.yp = invertY ? -(baseYp + 0.1) : baseYp;
  a.zp = 0;
  a.ang = 0.5 * Math.sin(2 * a.tm) + 0.5;
  a.xq = a.xp;
  a.sinang = Math.sin(a.ang);
  a.cosang = Math.cos(a.ang);
  a.yq = a.yp * a.sinang + a.zp * a.cosang;
  a.zq = a.yp * a.cosang - a.zp * a.sinang;
  a.yq = a.yp;
  a.zq = a.zp;
  a.ang = 8 * a.tm;
  a.sinang = Math.sin(a.ang);
  a.cosang = Math.cos(a.ang);
  a.xp = a.xq * a.sinang + a.yq * a.cosang;
  a.yp = a.xq * a.cosang - a.yq * a.sinang;
  a.zp = a.zq - 0.3;
  a.ang = 3.14 + 1.5 * Math.sin(2 * a.tm - 0.5);
  a.sinang = Math.sin(a.ang);
  a.cosang = Math.cos(a.ang);
  a.xq = a.xp;
  a.yq = a.yp * a.sinang + a.zp * a.cosang;
  a.zq = a.yp * a.cosang - a.zp * a.sinang;
  a.ang = -1 + Math.cos(3.1 * a.tm + 0.5);
  a.sinang = Math.sin(a.ang);
  a.cosang = Math.cos(a.ang);
  a.xp = a.xq * a.sinang + a.yq * a.cosang;
  a.yp = a.xq * a.cosang - a.yq * a.sinang;
  a.zp = a.zq - 0.35;
  a.ang = 1.75 * Math.cos(2.3 * a.tm) - 1.05;
  a.sinang = Math.sin(a.ang);
  a.cosang = Math.cos(a.ang);
  a.xq = a.xp * a.sinang + a.zp * a.cosang;
  a.yq = a.yp;
  a.zq = a.xp * a.cosang - a.zp * a.sinang;
  a.ang = 0.5 * Math.cos(a.tm) - 0.5;
  a.sinang = Math.sin(a.ang);
  a.cosang = Math.cos(a.ang);
  a.xp = a.xq;
  a.yp = a.yq * a.cosang - a.zq * a.sinang;
  a.zp = a.yq * a.sinang + a.zq * a.cosang + 2;
  a.xs = safeDiv(a.xp, a.zp);
  a.ys = safeDiv(a.yp, a.zp);
  a.x = a.xs + 0.5;
  a.y = 1.3 * a.ys + 0.5;
  a.a = 1e-5 < Math.abs(equalZeroOrOne(a.q8, 1)) ? 1 - sample : sample;
  a.a *= a.a;
  a.r1 = a.t1;
  a.g1 = a.t2;
  a.b1 = a.t3;
  a.r2 = a.t4;
  a.g2 = a.t5;
  a.b2 = a.t6;
  a.r = a.r1 * a.flip + a.r2 * (1 - a.flip);
  a.g = a.g1 * a.flip + a.g2 * (1 - a.flip);
  a.b = a.b1 * a.flip + a.b2 * (1 - a.flip);
  return a;
}

function applyWaveFrame(
  a: Record<string, number>,
  props: Mig085Properties,
): Record<string, number> {
  a.q1 = props.q1;
  a.q8 = props.q8;
  a.t1 = props.t1;
  a.t2 = props.t2;
  a.t3 = props.t3;
  a.t4 = props.t4;
  a.t5 = props.t5;
  a.t6 = props.t6;
  return a;
}

export function buildAdaptedMig085Preset(
  rawMig085: StockPresetRecord,
  getCurrentProps: () => Mig085Properties,
): StockPresetRecord {
  const cloned = JSON.parse(JSON.stringify(rawMig085)) as MutableMig085Preset;
  cloned.baseVals = {
    ...cloned.baseVals,
    warp: 0,
    wave_a: 0,
  };
  cloned.pixel_eqs = "";

  cloned.init_eqs = (a) => {
    const props = getCurrentProps();
    a.q1 = props.q1;
    a.q8 = props.q8;
    a.zoom = props.zoom;
    a.monitor = a.q1;
    return a;
  };

  cloned.frame_eqs = (a) => {
    const props = getCurrentProps();
    a.q1 = props.q1;
    a.q8 = props.q8;
    a.zoom = props.zoom;
    a.monitor = a.q1;
    return a;
  };

  const w0 = cloned.waves.at(0);
  if (w0) {
    w0.init_eqs = (a) => initWaveVars(a, getCurrentProps());
    w0.frame_eqs = (a) => applyWaveFrame(a, getCurrentProps());
    w0.point_eqs = (a) => evalMig085WavePointEqs(a, false);
  }

  const w1 = cloned.waves.at(1);
  if (w1) {
    w1.init_eqs = (a) => initWaveVars(a, getCurrentProps());
    w1.frame_eqs = (a) => applyWaveFrame(a, getCurrentProps());
    w1.point_eqs = (a) => evalMig085WavePointEqs(a, true);
  }

  return cloned;
}
