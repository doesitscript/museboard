/**
 * Activity capture: frontend contract mirrors backend/capture/models.py.
 * Related: capture-decode.ts validates responses; api.ts sends capture requests.
 * First-party origin and compatibility map: docs/CAPABILITY-MAP.md#activity-capture.
 */
import type { ReviewApi } from "./observations/review-types";

export interface Capture {
  schema_version: 1;
  mode?: "continuous" | "range";
  id: string;
  run_id: string;
  sdk_version: string;
  transport: string | null;
  transport_version: string | null;
  source_hash: string;
  started_at: string;
  ended_at: string | null;
  status: "recording" | "stopped" | "failed" | "interrupted";
  elapsed_seconds: number;
  sample_count: number;
  message: string | null;
}
export type MarkerKind = "point" | "range_start" | "range_end";
export type SignalContext =
  "unverified" | "nearby_saved_eeg" | "no_nearby_saved_eeg";

export interface MarkerRevision {
  signal_context?: SignalContext;
  label: string;
  tags?: string[];
  at_seconds: number;
  changed_at: string;
}
export interface Marker {
  signal_context?: SignalContext;
  id: string;
  capture_id: string;
  kind: MarkerKind;
  label: string;
  tags?: string[];
  at_seconds: number;
  original_at_seconds: number;
  clicked_at: string | null;
  received_at: string;
  range_id: string | null;
  revision: number;
  history: MarkerRevision[];
}
export interface MarkerInput {
  kind: MarkerKind;
  label: string;
  tags?: string[];
  clicked_at: string;
  at_seconds?: number;
}
export interface MarkerUpdate {
  label: string;
  tags?: string[];
  at_seconds: number;
}
export interface CaptureApi {
  reviews?: ReviewApi;
  list: () => Promise<Capture[]>;
  get: (id: string) => Promise<Capture>;
  start: (runId: string, mode?: "continuous" | "range") => Promise<Capture>;
  stop: (id: string) => Promise<Capture>;
  markers: (id: string) => Promise<Marker[]>;
  addMarker: (id: string, body: MarkerInput) => Promise<Marker>;
  editMarker: (
    id: string,
    markerId: string,
    body: MarkerUpdate,
  ) => Promise<Marker>;
  exports: (id: string) => {
    samples: string;
    markers: string;
    manifest: string;
  };
  rangeExport?: (id: string, rangeId: string) => string;
}
