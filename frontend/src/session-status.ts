/** First-party session visibility contract; see SessionStatus, useCaptureController
 * and docs/dashboard/SESSION-STATUS.md. No physical power/contact inference.
 */
import type { Capture, Marker } from "./capture-types";

export interface RecordingStatus {
  ready: boolean;
  error: string;
  status: Capture["status"] | null;
  sampleCount: number;
  elapsedSeconds: number;
  lastStoredAt: number | null;
  markers?: readonly Marker[];
}
export const STATUS_STALE_MS = 5000;
