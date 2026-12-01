/**
 * Pure deterministic scaling, quantization, clamped symlog, and channel projection helpers.
 *
 * Capability: visualization workspace (Phase 2, F02, F08, C2-B, C3-A, M5).
 * Guarantees exact 4x unclipped linear ratios, +/-0.5 LSB 8-bit quantization,
 * non-negative dB floor 1e-12, and clamped diverging symlog (never log10 on negative deltaP).
 */

import type {
  ChannelMeta,
  ChannelProjectionSpec,
  TimeSeriesFrame,
} from "../contracts";

export const PSD_DB_FLOOR = 1e-12;
export const DEFAULT_SYMLOG_S0 = 0.1;

export interface ScaledResult {
  readonly value: number;
  readonly clipped: boolean;
}

/** Map unclipped uV into WebGL NDC [-1, +1] preserving exact linear amplitude ratios. */
export function scaleLinearUv(
  valueUv: number,
  scaleUv: number,
  dcOffset = 0,
): ScaledResult {
  if (
    !Number.isFinite(valueUv) ||
    !Number.isFinite(scaleUv) ||
    !Number.isFinite(dcOffset) ||
    scaleUv <= 0
  ) {
    return { value: 0, clipped: false };
  }
  const normalized = (valueUv - dcOffset) / scaleUv;
  if (normalized > 1) return { value: 1, clipped: true };
  if (normalized < -1) return { value: -1, clipped: true };
  return { value: normalized, clipped: false };
}

/** Fixed 8-bit quantization [0..255] (128 = 0 uV, quantization error <= +/-0.5 LSB). */
export function quantizeToUint8(
  valueUv: number,
  vRefUv: number,
  dcOffset = 0,
): { readonly byte: number; readonly clipped: boolean } {
  if (
    !Number.isFinite(valueUv) ||
    !Number.isFinite(vRefUv) ||
    !Number.isFinite(dcOffset) ||
    vRefUv <= 0
  ) {
    return { byte: 128, clipped: false };
  }
  const raw = 128 + ((valueUv - dcOffset) / vRefUv) * 127;
  if (raw > 255) return { byte: 255, clipped: true };
  if (raw < 0) return { byte: 0, clipped: true };
  return { byte: Math.round(raw), clipped: false };
}

/** Nonnegative PSD color scaling onto [0, 1] via Linear or Calibrated dB (floor 1e-12). */
export function scaleNonnegPsd(
  power: number,
  mode: "linear" | "db",
  opts: {
    readonly pMax: number;
    readonly pRef?: number;
    readonly minDb: number;
    readonly maxDb: number;
  },
): ScaledResult {
  if (!Number.isFinite(power) || power < 0) {
    return { value: 0, clipped: false };
  }
  if (mode === "linear") {
    if (!Number.isFinite(opts.pMax) || opts.pMax <= 0) {
      return { value: 0, clipped: false };
    }
    const denom = Math.max(PSD_DB_FLOOR, opts.pMax);
    const ratio = power / denom;
    if (ratio > 1) return { value: 1, clipped: true };
    return { value: Math.max(0, ratio), clipped: false };
  }
  const rawPRef = opts.pRef ?? 1;
  if (
    !Number.isFinite(rawPRef) ||
    !Number.isFinite(opts.minDb) ||
    !Number.isFinite(opts.maxDb) ||
    opts.maxDb <= opts.minDb
  ) {
    return { value: 0, clipped: false };
  }
  const pRef = Math.max(PSD_DB_FLOOR, rawPRef);
  const db = 10 * Math.log10(Math.max(power, PSD_DB_FLOOR) / pRef);
  const span = Math.max(1e-6, opts.maxDb - opts.minDb);
  const norm = (db - opts.minDb) / span;
  if (norm > 1) return { value: 1, clipped: true };
  if (norm < 0) return { value: 0, clipped: true };
  return { value: norm, clipped: false };
}

/**
 * Signed spectral delta scaling onto [-1, +1] for diverging colormaps.
 * NEVER applies log10(deltaP); supports Linear Signed and Clamped Symlog (C2-B).
 */
export function scaleSignedDelta(
  deltaP: number,
  mode: "linear_signed" | "symlog",
  opts: { readonly deltaPMax: number; readonly symlogS0?: number },
): ScaledResult {
  if (
    !Number.isFinite(deltaP) ||
    !Number.isFinite(opts.deltaPMax) ||
    opts.deltaPMax <= 0
  ) {
    return { value: 0, clipped: false };
  }
  if (mode === "linear_signed") {
    const norm = deltaP / opts.deltaPMax;
    if (norm > 1) return { value: 1, clipped: true };
    if (norm < -1) return { value: -1, clipped: true };
    return { value: norm, clipped: false };
  }
  const rawS0 = opts.symlogS0 ?? DEFAULT_SYMLOG_S0;
  if (!Number.isFinite(rawS0) || rawS0 <= 0) {
    return { value: 0, clipped: false };
  }
  const s0 = Math.max(PSD_DB_FLOOR, rawS0);
  const denom = Math.log10(1 + opts.deltaPMax / s0);
  if (denom <= 0) return { value: 0, clipped: false };
  const sign = Math.sign(deltaP);
  const raw = (sign * Math.log10(1 + Math.abs(deltaP) / s0)) / denom;
  if (raw > 1) return { value: 1, clipped: true };
  if (raw < -1) return { value: -1, clipped: true };
  return { value: raw, clipped: false };
}

function validateTimeSeriesProjection(projection: ChannelProjectionSpec): void {
  if (projection.aggregationKind === "post_fft_power_mean") {
    throw new Error(
      "post_fft_power_mean cannot be projected directly on a TimeSeriesFrame",
    );
  }
  if (projection.channels === "ALL") {
    if (projection.aggregationKind === "single_channel") {
      throw new Error("single_channel projection cannot use channels='ALL'");
    }
    return;
  }
  if (projection.channels.length === 0) {
    throw new Error("ChannelProjectionSpec channels must be nonempty");
  }
  if (new Set(projection.channels).size !== projection.channels.length) {
    throw new Error("ChannelProjectionSpec channels must be unique");
  }
  if (
    projection.aggregationKind === "single_channel" &&
    projection.channels.length !== 1
  ) {
    throw new Error("single_channel projection requires exactly one channel");
  }
}

/**
 * Deterministic client-side channel projection for direct TimeSeriesFrame subscriptions (C3-A, M5).
 * Projects strictly by exact channelId (never guesses by index).
 */
export function projectTimeSeriesFrame(
  frame: TimeSeriesFrame,
  projection: ChannelProjectionSpec,
): TimeSeriesFrame {
  validateTimeSeriesProjection(projection);
  if (
    projection.channels === "ALL" &&
    projection.aggregationKind !== "pre_fft_waveform_mean"
  ) {
    return frame;
  }
  const indexByName = new Map<string, number>();
  frame.channels.forEach((ch, idx) => {
    indexByName.set(ch.channelId, idx);
  });

  const targetIds =
    projection.channels === "ALL"
      ? frame.channels.map((ch) => ch.channelId)
      : projection.channels;

  const indices: number[] = [];
  const selectedMeta: ChannelMeta[] = [];
  for (const id of targetIds) {
    const idx = indexByName.get(id);
    if (idx === undefined) {
      throw new Error(`Channel ${id} not found in incoming TimeSeriesFrame`);
    }
    indices.push(idx);
    const meta = frame.channels[idx];
    selectedMeta.push(
      projection.aggregationKind === "single_channel"
        ? { ...meta, aggregationKind: "single_channel" }
        : meta,
    );
  }

  if (projection.aggregationKind === "pre_fft_waveform_mean") {
    const label = `waveform_mix_mean(${targetIds.join(",")})`;
    const meanMeta: ChannelMeta = {
      channelId: label,
      label,
      units: selectedMeta[0]?.units ?? "uV",
      aggregationKind: "pre_fft_waveform_mean",
    };
    const meanSamples = frame.samples.map((row) => {
      let sum = 0;
      for (const idx of indices) {
        sum += row[idx] ?? 0;
      }
      return [sum / indices.length];
    });
    return {
      ...frame,
      channels: [meanMeta],
      samples: meanSamples,
    };
  }

  const projectedSamples = frame.samples.map((row) =>
    indices.map((idx) => row[idx] ?? 0),
  );
  return {
    ...frame,
    channels: selectedMeta,
    samples: projectedSamples,
  };
}
