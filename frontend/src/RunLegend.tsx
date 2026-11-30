/**
 * Runtime status: first-party explanations shared with RuntimeStatus history.
 * Keep wording aligned with runtime.py checks and service.py run outcomes.
 */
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
        Transport is the software that received and decoded this run&apos;s
        headband data (OpenMuse by default, or LibMuse when explicitly enabled).
        Its saved name and version help compare recording behavior across
        updates. Unrecorded or unavailable means the value was not saved, not
        zero.
      </p>
    </aside>
  );
}
