/**
 * Activity capture: shared control state and API operations; first-party implementation.
 * Related: CapturePanel, capture-types.ts, api.ts and backend/capture/manager.py.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
 */
import { useEffect, useState } from "react";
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
  onRecordingStatus?: (status: RecordingStatus) => void;
}

export function useCaptureController({
  client,
  runId,
  connected,
}: Readonly<CaptureProps>) {
  const [history, setHistory] = useState<Capture[]>([]);
  const [selected, setSelected] = useState("");
  const [capture, setCapture] = useState<Capture | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [label, setLabel] = useState(DEFAULT_ACTIVITY);
  const [tagText, setTagText] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [statusReady, setStatusReady] = useState(false);
  const [progress, setProgress] = useState<{
    id: string;
    count: number;
    at: number | null;
  } | null>(null);
  function noteProgress(recording: Capture) {
    // Stored counters come from capture API polling, independently of browser EEG.
    const at = Date.now();
    setProgress((previous) =>
      previous?.id === recording.id && previous.count === recording.sample_count
        ? previous
        : {
            id: recording.id,
            count: recording.sample_count,
            at: previous?.id === recording.id ? at : null,
          },
    );
  }

  useEffect(() => {
    let alive = true;
    void client
      .list()
      .then((items) => {
        if (alive) {
          setHistory(items);
          setSelected(
            items.find((item) => item.status === "recording")?.id ??
              items.at(0)?.id ??
              "",
          );
          if (!items.length) setStatusReady(true);
        }
      })
      .catch((reason: unknown) => {
        if (alive) setError(message(reason));
      });
    return () => {
      alive = false;
    };
  }, [client]);

  useEffect(() => {
    if (!selected) return;
    let alive = true;
    const refresh = () => {
      void Promise.all([client.get(selected), client.markers(selected)])
        .then(([recording, items]) => {
          if (alive) {
            setCapture(recording);
            noteProgress(recording);
            setStatusReady(true);
            setMarkers(items);
          }
        })
        .catch((reason: unknown) => {
          // Capture safety: a polling outage must not hide a failed-stop warning.
          if (alive) setError((previous) => previous || message(reason));
        });
    };
    refresh();
    const timer =
      capture?.status === "recording"
        ? window.setInterval(refresh, 1000)
        : undefined;
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [client, selected, capture?.status]);

  async function action(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (reason: unknown) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }
  async function refresh(id: string) {
    const [recording, items, all] = await Promise.all([
      client.get(id),
      client.markers(id),
      client.list(),
    ]);
    setCapture(recording);
    noteProgress(recording);
    setStatusReady(true);
    setMarkers(items);
    setHistory(all);
  }
  async function start(mode: "continuous" | "range" = "continuous") {
    if (!runId) return null;
    const recording = await client.start(runId, mode);
    setSelected(recording.id);
    setCapture(recording);
    noteProgress(recording);
    setStatusReady(true);
    setMarkers([]);
    setTime("");
    setHistory((items) => [recording, ...items]);
    return recording;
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
      const atSeconds = autoStart ? 0 : explicitTime(time);
      const body: MarkerInput = {
        kind,
        label: kind === "range_end" ? "Interesting" : label,
        ...(tags === undefined ? {} : { tags }),
        clicked_at: clickedAt,
        ...(atSeconds === undefined ? {} : { at_seconds: atSeconds }),
      };
      try {
        await recordMarker(client, recording.id, body, autoStart);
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
    setSelected(id);
    setCapture(null);
    setStatusReady(false);
    setMarkers([]);
    setTime("");
  }
  function startRecording() {
    void action(async () => {
      await start();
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
  return {
    statusReady,
    lastStoredAt: progress?.at ?? null,
    history,
    selected,
    capture,
    markers,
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
    await client.addMarker(id, body);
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

function explicitTime(value: string): number | undefined {
  return value.trim() ? Number(value) : undefined;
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
    capture !== null &&
    validTime &&
    ((active && connected) || time.trim() !== "");
  const canStartRange =
    !openRange &&
    validTime &&
    (canMark || (connected && runId !== null && !time.trim()));
  // A live-input warning must never remove the user's way to finish or stop.
  const canEndRange = canFinishRange(openRange, capture, validTime, time);
  return { active, openRange, canMark, canStartRange, canEndRange };
}
function canFinishRange(
  openRange: Marker | undefined,
  capture: Capture | null,
  validTime: boolean,
  time: string,
): boolean {
  return (
    Boolean(openRange) &&
    capture !== null &&
    validTime &&
    (capture.status === "recording" || time.trim() !== "")
  );
}

function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "Recording operation failed";
}
