/** Explicit session recovery control; first-party source and limits in useSessionRecovery. */
import { useEffect } from "react";
import type { LabApi, Run } from "../api";
import { useSessionRecovery } from "./useSessionRecovery";

export default function SessionRecovery(
  props: Readonly<{
    client: LabApi;
    caseId: string;
    deviceId: string;
    disabled: boolean;
    onRestore: (run: Run) => void;
    onBusyChange?: (busy: boolean) => void;
  }>,
) {
  const recovery = useSessionRecovery(props);
  const reportBusy = props.onBusyChange;
  useEffect(() => {
    reportBusy?.(recovery.busy);
  }, [reportBusy, recovery.busy]);
  return (
    <section className="panel" aria-label="Connection recovery">
      <button
        disabled={props.disabled || recovery.busy}
        onClick={() => {
          void recovery.recover();
        }}
      >
        Restore / Reconnect
      </button>
      <p className="muted">
        Restore an existing backend session first. Otherwise reconnect to the
        selected headband. This does not restart a stopped recording.
      </p>
      {recovery.notice && <p role="status">{recovery.notice}</p>}
      {recovery.error && <p role="alert">{recovery.error}</p>}
    </section>
  );
}
