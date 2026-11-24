/** First-party saved observation contract from backend/analysis and FIRST-PASS-IMPLEMENTATION.md. */
import type { Marker } from "../capture-types";

export interface ReviewIndex {
  id: string;
  capture_id: string;
  range_id: string | null;
  created_at: string;
  labels: string[];
  sample_count: number;
  algorithm_version: "activity_summary_v1";
}

export interface TimePoint {
  seconds: number;
  value: number;
}

export interface SpectrumPoint {
  frequency_hz: number;
  power: number;
}

export interface ChannelReview {
  name: string;
  status: "valid" | "insufficient_data" | "flat";
  valid_windows: number;
  excluded_windows: number;
  alpha_relative: number | null;
  peak_hz: number | null;
  waveform: TimePoint[];
  spectrum: SpectrumPoint[];
  alpha_windows: TimePoint[];
}

export interface Review extends ReviewIndex {
  schema_version: 1;
  capture_status: "stopped" | "failed" | "interrupted";
  source_sha256: string;
  sample_rate_hz: 256;
  window_samples: 1024;
  step_samples: 512;
  alpha_band_hz: [8, 13];
  normalization_band_hz: [1, 40];
  markers: Marker[];
  warnings: string[];
  channels: ChannelReview[];
}

export interface ReviewApi {
  list(captureId: string): Promise<ReviewIndex[]>;
  get(captureId: string, reportId: string): Promise<Review>;
  create(captureId: string, rangeId: string | null): Promise<Review>;
}
