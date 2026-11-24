/** First-party marker messages; shared by capture controls and saved marker rows.
 * Source/semantics: docs/dashboard/BOOKMARK-CONTINUITY-DESIGN.md.
 */
import type { Marker, SignalContext } from "../capture-types";
export function signalContextText(context?: SignalContext): string {
  if (context === "nearby_saved_eeg")
    return "At save: nearby saved EEG (not a contact check)";
  if (context === "no_nearby_saved_eeg")
    return "At save: no nearby saved EEG; observation still saved";
  return "Signal context at save: unverified";
}
export function savedMarkerNotice(saved: Marker): string {
  let text = `Saved ${saved.kind.replace("_", " ")}: ${saved.label} at ${saved.at_seconds.toFixed(3)} s`;
  if (saved.tags?.length) text += " · " + saved.tags.join(", ");
  return text;
}
