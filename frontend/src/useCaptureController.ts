/**
 * Activity capture: shared control state and API operations; first-party implementation.
 * Related: CapturePanel, capture-types.ts, api.ts and backend/capture/manager.py.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
 */
import { useEffect, useState } from "react";
import type {
  Capture,
  CaptureApi,
  Marker,
  MarkerKind,
  MarkerUpdate,
} from "./capture-types";

export interface CaptureProps {
  client: CaptureApi;
  runId: string | null;
  connected: boolean;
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
  const [label, setLabel] = useState("Interesting");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    void client
      .list()
      .then((items) => {
        if (alive) {
          setHistory(items);
          setSelected(items[0]?.id ?? "");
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
            setMarkers(items);
          }
        })
        .catch((reason: unknown) => {
          if (alive) setError(message(reason));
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
    setMarkers(items);
    setHistory(all);
  }
  async function start(mode: "continuous" | "range" = "continuous") {
    if (!runId) return null;
    const recording = await client.start(runId, mode);
    setSelected(recording.id);
    setCapture(recording);
    setMarkers([]);
    setTime("");
    setHistory((items) => [recording, ...items]);
    return recording;
  }
  function mark(kind: MarkerKind) {
    // Capture the button time before any asynchronous HTTP/file startup work.
    const clickedAt = new Date().toISOString();
    void action(async () => {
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
      await client.addMarker(recording.id, {
        kind,
        label,
        clicked_at: clickedAt,
        ...(atSeconds === undefined ? {} : { at_seconds: atSeconds }),
      });
      await refresh(recording.id);
    });
  }

  function choose(id: string) {
    setSelected(id);
    setCapture(null);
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
    history,
    selected,
    capture,
    markers,
    label,
    time,
    busy,
    error,
    setLabel,
    setTime,
    choose,
    startRecording,
    stopRecording,
    saveMarker,
    mark,
    ...controls(capture, markers, time, connected, runId),
  };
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
    capture !== null && validTime && (active || time.trim() !== "");
  const canStartRange =
    !openRange &&
    validTime &&
    (canMark || (connected && runId !== null && !time.trim()));
  return { active, openRange, canMark, canStartRange };
}
function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "Recording operation failed";
}
