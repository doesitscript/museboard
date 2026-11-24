export default function RunLegend() {
  return (
    <aside className="muted" aria-label="Run results explained">
      <h4>Reading these results</h4>
      <p>
        EEG samples are decoded readings delivered to this app, not radio
        packets. Duration includes connecting and cleanup; it is not the
        measured EEG recording length.
      </p>
      <p>
        For capture sessions, Passed means EEG arrived and cleanup completed. It
        does not confirm good electrode contact or accurate timing. Failed means
        an error ended the attempt; Blocked means prerequisites were missing;
        Cancelled means it was stopped early.
      </p>
      <p>
        Transport identifies the acquisition library. Sample SDK is a developer
        reference. Unrecorded or unavailable means the value was not saved, not
        zero.
      </p>
    </aside>
  );
}
