/** First-party status strip: App receipt times + existing capture polling.
 * Source: user-requested visibility correction; docs/dashboard/SESSION-STATUS.md.
 * Display only; does not start/stop acquisition or infer electrode contact.
 */
import SavedObservationStatus from "./capture/SavedObservationStatus";
import { useEffect, useState } from "react";
import { STATUS_STALE_MS, type RecordingStatus } from "./session-status";

export default function SessionStatus({
  connected,
  active,
  lastEegAt,
  recording,
  onLiveReadyChange,
}: Readonly<{
  connected: boolean;
  active: boolean;
  lastEegAt: number | null;
  recording: RecordingStatus | null;
  onLiveReadyChange?: (ready: boolean) => void;
}>) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const age = lastEegAt === null ? null : Math.max(0, now - lastEegAt);
  const fresh = active && connected && age !== null && age < STATUS_STALE_MS;
  const headband = bandStatus(active, connected, age);
  const saving = recordingStatus(recording, fresh, now);
  // First-party control de-escalation; stop/review remain available in CapturePanel.
  const liveReady =
    fresh &&
    Boolean(recording?.ready) &&
    !recording?.error &&
    (recording?.status !== "recording" || saving.tone === "good");
  useEffect(() => {
    onLiveReadyChange?.(liveReady);
  }, [onLiveReadyChange, liveReady]);
  return (
    <section className="session-status" aria-label="Live session status">
      <p role="status" aria-label="Headband status" data-tone={headband.tone}>
        <strong>Headband: {headband.text}</strong>
        {age !== null && (
          <span> · Last EEG {Math.floor(age / 1000)} s ago</span>
        )}
      </p>
      <p role="status" aria-label="Recording status" data-tone={saving.tone}>
        <strong>{saving.text}</strong>
      </p>
      <SavedObservationStatus recording={recording} />
      <small>
        This reports the app connection, not the band’s power. Wearing or
        connecting the band does not start recording. Use Start recording or
        Start range.{" "}
        {!liveReady &&
          "Live recording starts are disabled until input is ready. During an open recording, point bookmarks remain available even in signal gaps."}
      </small>
    </section>
  );
}
function bandStatus(active: boolean, connected: boolean, age: number | null) {
  if (!active) return { text: "Disconnected from this app", tone: "warning" };
  if (age === null) return { text: "Waiting for EEG", tone: "warning" };
  if (!connected)
    return { text: "Disconnected from this app", tone: "warning" };
  if (age >= STATUS_STALE_MS) return { text: "No recent EEG", tone: "warning" };
  return { text: "Receiving EEG", tone: "good" };
}
function recordingStatus(
  recording: RecordingStatus | null,
  fresh: boolean,
  now: number,
) {
  if (recording?.error)
    return {
      text: "Recording needs attention — status could not be confirmed. Check recording controls.",
      tone: "warning",
    };
  if (!recording?.ready)
    return { text: "Checking recording status…", tone: "warning" };
  if (recording.status === "failed" || recording.status === "interrupted")
    return {
      text: `Recording needs attention — ${recording.status}. Check recording controls.`,
      tone: "warning",
    };
  if (recording.status !== "recording")
    return { text: "Not recording — data is not being saved", tone: "warning" };
  if (!fresh)
    return {
      text: "Recording needs attention — no fresh EEG is reaching this view.",
      tone: "warning",
    };
  if (
    recording.sampleCount === 0 ||
    recording.lastStoredAt === null ||
    now - recording.lastStoredAt >= STATUS_STALE_MS
  )
    return {
      text: "Recording needs attention — Stored count has not advanced recently.",
      tone: "warning",
    };
  return {
    text: `Recording · ${String(recording.sampleCount)} stored samples · ${recording.elapsedSeconds.toFixed(1)} s`,
    tone: "good",
  };
}
