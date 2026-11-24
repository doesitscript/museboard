/**
 * Activity capture: shared control state and API operations; first-party implementation.
 * Related: CapturePanel, capture-types.ts, api.ts and backend/capture/manager.py.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
 */
import { savedMarkerNotice } from "./capture/marker-display";
import { markerOffset } from "./capture/marker-timestamps";
import { useState } from "react";
import { useCaptureData } from "./capture/useCaptureData";
import type { RecordingStatus } from "./session-status";
import { DEFAULT_ACTIVITY, observationTags } from "./observations/activities";
import type {
  Capture,
  CaptureApi,
  Marker,
  MarkerKind,
  MarkerUpdate,
  MarkerInput,
} from "./capture-types";

export interface CaptureProps {
  client: CaptureApi;
  runId: string | null;
  connected: boolean;
  refreshKey?: number;
  onRecordingStatus?: (status: RecordingStatus) => void;
}

export function useCaptureController({
  client,
  runId,
  connected,
  refreshKey,
}: Readonly<CaptureProps>) {
  const [label, setLabel] = useState(DEFAULT_ACTIVITY);
  const [tagText, setTagText] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const data = useCaptureData(client, runId, setError, refreshKey);
  const { capture, markers, refresh, start } = data;

  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    setSavedNotice("");
    try {
      await work();
    } catch (reason: unknown) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  function mark(kind: MarkerKind) {
    // Capture the button time before any asynchronous HTTP/file startup work.
    const clickedAt = new Date().toISOString();
    void action(async () => {
      const tags = kind === "range_end" ? undefined : observationTags(tagText);
      let recording = capture;
      let autoStart = false;
      if (
        kind === "range_start" &&
        recording?.status !== "recording" &&
        !time.trim()
      ) {
        recording = await start("range");
        autoStart = true;
      }
      if (!recording) return;
      const atSeconds = markerOffset({ kind, recording, autoStart, time });
      const body: MarkerInput = {
        kind,
        label: kind === "range_end" ? "Interesting" : label,
        ...(tags === undefined ? {} : { tags }),
        clicked_at: clickedAt,
        ...(atSeconds === undefined ? {} : { at_seconds: atSeconds }),
      };
      try {
        const saved = await recordMarker(client, recording.id, body, autoStart);
        setSavedNotice(savedMarkerNotice(saved));
        setTime("");
      } catch (error) {
        try {
          await refresh(recording.id);
        } catch {
          /* Preserve the actionable save/cleanup error during an outage. */
        }
        throw error;
      }
      await refresh(recording.id);
    });
  }

  function choose(id: string) {
    setSavedNotice("");
    data.choose(id);
    setTime("");
  }
  function startRecording() {
    void action(async () => {
      await start();
      setTime("");
    });
  }
  function stopRecording() {
    if (!capture) return;
    void action(async () => {
      await client.stop(capture.id);
      await refresh(capture.id);
    });
  }
  function saveMarker(id: string, update: MarkerUpdate) {
    if (!capture) return;
    void action(async () => {
      await client.editMarker(capture.id, id, update);
      await refresh(capture.id);
    });
  }
  function applyRangeLabels(marker: Marker) {
    void action(async () => {
      if (!capture) return;
      await client.editMarker(capture.id, marker.id, {
        label,
        tags: observationTags(tagText),
        at_seconds: marker.at_seconds,
      });
      setSavedNotice("Saved labels for the open range.");
      await refresh(capture.id);
    });
  }
  return {
    applyRangeLabels,
    savedNotice,
    ...data,
    label,
    tagText,
    time,
    busy,
    error,
    setLabel,
    setTagText,
    setTime,
    choose,
    startRecording,
    stopRecording,
    saveMarker,
    mark,
    ...controls(capture, markers, time, connected, runId),
  };
}
async function recordMarker(
  client: CaptureApi,
  id: string,
  body: MarkerInput,
  autoStart: boolean,
) {
  try {
    return await client.addMarker(id, body);
  } catch (error) {
    if (autoStart) {
      try {
        await client.stop(id);
      } catch {
        throw new Error(
          "Opening marker failed and recording could not be stopped. Use Stop recording before continuing.",
        );
      }
    }
    throw error;
  }
}

function controls(
  capture: Capture | null,
  markers: Marker[],
  time: string,
  connected: boolean,
  runId: string | null,
) {
  const active = capture?.status === "recording";
  const openRange = markers.find(
    (item) =>
      item.kind === "range_start" &&
      !markers.some(
        (end) => end.kind === "range_end" && end.range_id === item.range_id,
      ),
  );
  const validTime =
    !time.trim() || (Number.isFinite(Number(time)) && Number(time) >= 0);
  const canMark =
    capture !== null && validTime && (active || time.trim() !== "");
  const rangeBlocksStart =
    Boolean(openRange) && (active || Boolean(time.trim()));
  const canStartRange =
    !rangeBlocksStart &&
    validTime &&
    (time.trim() ? capture !== null : connected && runId !== null);
  // A live-input warning must never remove the user's way to finish or stop.
  const canEndRange = canFinishRange(openRange, capture, validTime);
  return { active, openRange, canMark, canStartRange, canEndRange };
}
function canFinishRange(
  openRange: Marker | undefined,
  capture: Capture | null,
  validTime: boolean,
): boolean {
  return Boolean(openRange) && capture !== null && validTime;
}

function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "Recording operation failed";
}
