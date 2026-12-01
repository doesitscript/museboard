/**
 * Shared channel and aggregation mode presets for visualization inputs.
 */

import type { ChannelProjectionSpec } from "./contracts";

export interface ChannelModePreset {
  readonly id: string;
  readonly label: string;
  readonly projection: ChannelProjectionSpec;
}

export const CHANNEL_MODE_PRESETS: readonly ChannelModePreset[] = [
  {
    id: "ALL",
    label: "All Channels (4)",
    projection: {
      channels: "ALL",
      aggregationKind: "multi_channel_independent",
    },
  },
  {
    id: "TP9",
    label: "TP9",
    projection: { channels: ["TP9"], aggregationKind: "single_channel" },
  },
  {
    id: "AF7",
    label: "AF7",
    projection: { channels: ["AF7"], aggregationKind: "single_channel" },
  },
  {
    id: "AF8",
    label: "AF8",
    projection: { channels: ["AF8"], aggregationKind: "single_channel" },
  },
  {
    id: "TP10",
    label: "TP10",
    projection: { channels: ["TP10"], aggregationKind: "single_channel" },
  },
  {
    id: "waveform_mix_mean",
    label: "waveform_mix_mean (pre-FFT)",
    projection: {
      channels: "ALL",
      aggregationKind: "pre_fft_waveform_mean",
    },
  },
  {
    id: "spectral_power_mean",
    label: "spectral_power_mean (post-FFT)",
    projection: {
      channels: "ALL",
      aggregationKind: "post_fft_power_mean",
    },
  },
];
