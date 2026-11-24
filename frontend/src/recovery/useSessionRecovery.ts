/** First-party explicit recovery: currentSession is authoritative, not run history.
 * Related: SessionRecovery, useAcquisitionView, App and backend hardware lease.
 * Source/run: docs/dashboard/BOOKMARK-CONTINUITY-DESIGN.md. No auto recording.
 */
import { useRef, useState } from "react";
import type { LabApi, Run } from "../api";

export function useSessionRecovery({
  client,
  caseId,
  deviceId,
  onRestore,
}: Readonly<{
  client: LabApi;
  caseId: string;
  deviceId: string;
  onRestore: (run: Run) => void;
}>) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function recover() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!client.currentSession)
        throw new Error("Session recovery is unavailable.");
      const existing = await client.currentSession();
      if (existing) {
        onRestore(existing);
        setNotice(
          "Restored the existing session view. Existing recording state is checked separately.",
        );
        return;
      }
      if (!deviceId)
        throw new Error(
          "Scan and select your headband before reconnecting. No live session remains.",
        );
      const devices = await client.scan(caseId);
      if (!devices.some((item) => item.id === deviceId))
        throw new Error(
          "The selected headband was not found. Keep it powered on nearby, then retry.",
        );
      const started = await client.start(caseId, deviceId);
      if (started.status !== "running" && started.status !== "queued")
        throw new Error(
          started.message ?? "The headband connection did not start.",
        );
      onRestore(started);
      setNotice(
        "New connection requested; waiting for EEG. Recording has not been restarted. Use Start recording or Start range.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Recovery could not finish.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { recover, busy, error, notice };
}
