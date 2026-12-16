/**
 * Truthful user-facing inactivity labels and Butterchurn below-stage note formatting (DOE-96).
 */

import type { PaneStateSnapshot } from "./instance-types";

export function formatInactiveBannerText(snapshot: PaneStateSnapshot): string {
  const staleList =
    snapshot.staleSlots.length > 0
      ? ` (${snapshot.staleSlots.join(", ")})`
      : "";
  switch (snapshot.inactiveReason) {
    case "paused":
      return "Inactive (paused) — EEG updates frozen.";
    case "ended":
      return "Inactive (stream ended) — retained snapshot only, no new EEG.";
    case "gapped":
      return "Inactive (signal gapped) — stream interrupted.";
    case "error":
      return "Inactive (stream error) — input unavailable.";
    case "partial_slot_loss":
      return `Inactive (partial EEG loss >5s${staleList}) — required input stopped.`;
    case "stale_input":
      return `Inactive (no EEG >5s${staleList}) — waiting for samples.`;
    case "unbound":
      return "Inactive (unbound) — choose an active EEG source.";
    default:
      return "Inactive (no EEG) — waiting for EEG samples.";
  }
}

export function formatButterchurnBelowNote(
  snapshot: PaneStateSnapshot | null,
): string {
  if (!snapshot || snapshot.isInactive) {
    return "Butterchurn: no EEG input arriving — animation is frozen/inactive until live or replayed EEG resumes (presets also use engine-internal smoothing and random shader effects when active).";
  }
  return "Butterchurn: live EEG waveform drives reactive visuals alongside preset-specific time and random shader dynamics.";
}

export function resolvePaneStatusLabel(
  pane: {
    readonly missingCaptureId?: string | null;
    readonly missingPluginId?: string | null;
  },
  snapshot: PaneStateSnapshot | null,
): string {
  if (pane.missingCaptureId || pane.missingPluginId) return "placeholder";
  if (!snapshot) return "mounting";
  if (snapshot.state !== "active" || !snapshot.isInactive) {
    return snapshot.state;
  }
  const map: Record<string, string> = {
    paused: "paused",
    ended: "ended",
    gapped: "gapped",
    error: "error",
    partial_slot_loss: "partial loss",
    stale_input: "stale",
    unbound: "unbound",
    waiting_for_data: "waiting (no EEG)",
  };
  return (
    (snapshot.inactiveReason ? map[snapshot.inactiveReason] : null) ??
    "inactive"
  );
}
