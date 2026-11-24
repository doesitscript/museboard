/** First-party capture data polling and restoration; related useCaptureController and CapturePanel.
 * Source/run: docs/CAPABILITY-MAP.md#activity-capture. No parallel recording sink.
 */
import { useEffect, useState } from "react";
import type { Capture, CaptureApi, Marker } from "../capture-types";
export function useCaptureData(
  client: CaptureApi,
  runId: string | null,
  setError: (error: string | ((previous: string) => string)) => void,
  refreshKey = 0,
) {
  const [history, setHistory] = useState<Capture[]>([]);
  const [selected, setSelected] = useState("");
  const [capture, setCapture] = useState<Capture | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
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
  }, [client, runId, refreshKey, setError]);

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
    setHistory((items) => [recording, ...items]);
    return recording;
  }
  function choose(id: string) {
    setSelected(id);
    setCapture(null);
    setStatusReady(false);
    setMarkers([]);
  }

  return {
    history,
    selected,
    capture,
    markers,
    statusReady,
    lastStoredAt: progress?.at ?? null,
    refresh,
    start,
    choose,
  };
}
function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "Recording status unavailable";
}
