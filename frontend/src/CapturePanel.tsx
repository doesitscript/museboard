/**
 * Activity capture: dashboard controls; first-party feature requested by the user.
 * Related: useCaptureController, CaptureMarkers, MarkerEditor, api.ts and backend/capture.
 * Origins/run/replacement map: docs/CAPABILITY-MAP.md#activity-capture.
 */
import { useEffect } from "react";
import CaptureMarkers from "./CaptureMarkers";
import ActivityLabels from "./observations/ActivityLabels";
import ObservationReview from "./observations/ObservationReview";
import {
  type CaptureProps,
  useCaptureController,
} from "./useCaptureController";

export default function CapturePanel(props: Readonly<CaptureProps>) {
  const state = useCaptureController(props);
  const { capture, active, busy, openRange } = state;
  const onStatus = props.onRecordingStatus;
  useEffect(() => {
    onStatus?.({
      ready: state.statusReady,
      error: state.error,
      status: capture?.status ?? null,
      sampleCount: capture?.sample_count ?? 0,
      elapsedSeconds: capture?.elapsed_seconds ?? 0,
      lastStoredAt: state.lastStoredAt,
    });
  }, [onStatus, state.statusReady, state.error, state.lastStoredAt, capture]);
  const urls = capture ? props.client.exports(capture.id) : null;
  return (
    <section className="panel" aria-label="Recording and markers">
      <h2>Recording and markers</h2>
      <p className="muted">
        Start range begins a local recording; End range finishes it. Start
        recording instead keeps a longer capture open for point markers and
        multiple ranges. Times are seconds from recording start; leave blank for
        the click time. Selecting a label only prepares it; press Start range
        or, during a recording, Mark point to save it.
      </p>
      {state.error && <p role="alert">{state.error}</p>}
      <RecordingControls
        state={state}
        connected={props.connected}
        runId={props.runId}
      />
      {capture && (
        <p role="status">
          {capture.status} · {String(capture.sample_count)} stored samples ·{" "}
          {capture.elapsed_seconds.toFixed(1)} s
        </p>
      )}
      {capture?.message && <p role="status">{capture.message}</p>}
      <MarkerControls state={state} />
      {openRange && (
        <p>Open range: {openRange.label}. Its end has not been marked.</p>
      )}
      <CaptureMarkers
        capture={capture}
        markers={state.markers}
        busy={busy}
        save={state.saveMarker}
        rangeExport={props.client.rangeExport}
      />
      {capture && !active && props.client.reviews && (
        <ObservationReview
          capture={capture}
          markers={state.markers}
          client={props.client.reviews}
        />
      )}
      {capture && urls && !active && (
        <div className="row">
          <a href={urls.samples} download>
            Download EEG CSV
          </a>
          <a href={urls.markers} download>
            Download markers CSV
          </a>
          <a href={urls.manifest} download>
            Download metadata JSON
          </a>
        </div>
      )}
      <p className="muted">
        Labels are your observations. Contact quality and precise timing remain
        unvalidated. A point does not automatically extract surrounding data;
        completed ranges export their exact recorded interval.
      </p>
    </section>
  );
}

type State = ReturnType<typeof useCaptureController>;

function RecordingControls({
  state,
  connected,
  runId,
}: Readonly<{ state: State; connected: boolean; runId: string | null }>) {
  const { active, busy } = state;
  return (
    <div className="row">
      <button
        disabled={busy || !connected || !runId || active}
        onClick={state.startRecording}
      >
        Start recording
      </button>
      <button disabled={busy || !active} onClick={state.stopRecording}>
        Stop recording
      </button>
      <label>
        Saved recording
        <select
          value={state.selected}
          disabled={busy || active}
          onChange={(event) => {
            state.choose(event.target.value);
          }}
        >
          <option value="">Select a recording</option>
          {state.history.map((item) => (
            <option key={item.id} value={item.id}>
              {item.started_at} · {item.transport ?? "unidentified"}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function MarkerControls({ state }: Readonly<{ state: State }>) {
  const { busy, label, openRange } = state;
  return (
    <div className="row">
      <ActivityLabels
        label={label}
        tags={state.tagText}
        setLabel={state.setLabel}
        setTags={state.setTagText}
      />
      <label>
        Marker time in seconds (optional)
        <input
          type="number"
          min="0"
          step="0.001"
          value={state.time}
          onChange={(event) => {
            state.setTime(event.target.value);
          }}
        />
      </label>
      <button
        disabled={busy || !state.canMark || !label.trim()}
        onClick={() => {
          state.mark("point");
        }}
      >
        Mark point
      </button>
      <button
        disabled={busy || !state.canStartRange || !label.trim()}
        onClick={() => {
          state.mark("range_start");
        }}
      >
        Start range
      </button>
      <button
        disabled={busy || !state.canMark || !openRange}
        onClick={() => {
          state.mark("range_end");
        }}
      >
        End range
      </button>
    </div>
  );
}
