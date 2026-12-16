/** First-party stored-session algorithm API; mirrors backend/analysis/algorithms.py. */
import type { Capture, Marker } from "../capture-types";

export interface AnalysisAlgorithm {
  id: string;
  version: string;
  name: string;
  result_schema: string;
  status: "ready" | "implementation_pending";
  description: string;
}

export interface SpikeCandidate {
  channel: string;
  elapsed_seconds: number;
  amplitude: number;
}

export interface SpikeAnalysisPayload {
  status: "implementation_pending" | "complete";
  message: string;
  candidates: SpikeCandidate[];
}

export interface AnalysisPayloadBySchema {
  blink_spike_candidates_v1: SpikeAnalysisPayload;
}

export type AnalysisResultSchema = keyof AnalysisPayloadBySchema;
export type AnalysisPayload = AnalysisPayloadBySchema[AnalysisResultSchema];

export interface AnalysisRunResult {
  id: string;
  created_at: string;
  capture_id: string;
  capture_status: Exclude<Capture["status"], "recording">;
  sample_count: number;
  algorithm_id: string;
  algorithm_version: string;
  result_schema: AnalysisResultSchema;
  source_sha256: string;
  marker_snapshot_sha256: string;
  marker_snapshot: Marker[];
  warnings: string[];
  result: AnalysisPayload;
}

export interface AnalysisReportIndex {
  id: string;
  capture_id: string;
  algorithm_id: string;
  algorithm_version: string;
  created_at: string;
  sample_count: number;
}

export interface SpikeDemo {
  source: "synthetic";
  sample_rate_hz: number;
  injected_spikes: number;
  threshold: number;
  samples: number[];
  candidates: SpikeCandidate[];
}

export interface AnalysisApi {
  demo: () => Promise<SpikeDemo>;
  algorithms: () => Promise<AnalysisAlgorithm[]>;
  list: (
    captureId: string,
    algorithmId: string,
  ) => Promise<AnalysisReportIndex[]>;
  get: (
    captureId: string,
    algorithmId: string,
    reportId: string,
  ) => Promise<AnalysisRunResult>;
  run: (captureId: string, algorithmId: string) => Promise<AnalysisRunResult>;
}
