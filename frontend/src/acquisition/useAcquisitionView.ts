/** First-party acquisition view: event subscription, freshness and explicit reattachment.
 * Related: App, SessionRecovery, SessionStatus and backend session ownership.
 * Source: docs/CAPABILITY-MAP.md#athena-acquisition. No recording pipeline here.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { AcquisitionApi, NativeEvent, Run } from "../api";
import { DISPLAY_SAMPLE_LIMIT } from "../EegPanel";

type Sample = Extract<NativeEvent, { type: "eeg" }>;
const MAX_LOGS = 200;
export function useAcquisitionView(
  client: AcquisitionApi,
  setError: (error: string) => void,
  setRuns: (runs: Run[]) => void,
) {
  const [run, setRun] = useState<Run | null>(null);
  const [streamOwner, setStreamOwner] = useState<Run | null>(null);
  const [state, setState] = useState("Disconnected");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [count, setCount] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [lastEegAt, setLastEegAt] = useState<number | null>(null);
  const lastSequence = useRef(-1);
  const [viewRevision, setViewRevision] = useState(0);
  const adoptRun = useCallback((started: Run) => {
    setViewRevision((revision) => revision + 1);
    lastSequence.current = -1;
    setLastEegAt(null);
    setSamples([]);
    setCount(0);
    setLogs([]);
    setState("Restoring view");
    setRun(started);
    setStreamOwner(started);
  }, []);
  const clearRun = useCallback(() => {
    setRun(null);
    setState("Disconnected");
  }, []);
  useEffect(() => {
    if (!run) return;
    return client.subscribe(
      run.id,
      (event) => {
        if (
          event.sdk_version !== run.sdk_version ||
          event.sequence <= lastSequence.current
        ) {
          setError("Unexpected runtime version or event ordering");
          return;
        }
        lastSequence.current = event.sequence;
        if (event.type === "eeg") {
          setLastEegAt(Date.now());
          setState("Connected");
          setSamples((previous) => [
            ...previous.slice(1 - DISPLAY_SAMPLE_LIMIT),
            event,
          ]);
          setCount((previous) => previous + 1);
        } else if (event.type === "connection") {
          setState(event.state.charAt(0).toUpperCase() + event.state.slice(1));
        } else if (event.type === "log" || event.type === "error") {
          setLogs((previous) => [...previous, event.message].slice(-MAX_LOGS));
          if (event.type === "error") setError(event.message);
        }
      },
      setError,
      () => {
        setRun(null);
        setState("Disconnected");
        void client
          .runs()
          .then(setRuns)
          .catch((reason: unknown) => {
            setError(message(reason));
          });
      },
    );
  }, [client, run, setError, setRuns]);

  return {
    run,
    streamOwner,
    state,
    samples,
    count,
    logs,
    lastEegAt,
    adoptRun,
    clearRun,
    viewRevision,
  };
}
function message(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "Acquisition status could not be refreshed";
}
