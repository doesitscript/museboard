/**
 * Builtin Phase 3 visualization plugin registrations (01, 03, 04, 05).
 *
 * Phase 4 Butterchurn (02) and Phase 5 Dual Delta (06) are intentionally NOT
 * registered in Phases 1-3 scope.
 */

import { hasPlugin, registerPlugin } from "../registry";

export const PHASE3_PLUGIN_IDS = [
  "raw-stream",
  "scientific-waveform",
  "scientific-spectrogram",
  "scientific-psd-bands",
] as const;

export function ensureBuiltinPluginsRegistered(): void {
  if (!hasPlugin("raw-stream")) {
    registerPlugin("raw-stream", async () => {
      const mod = await import("./raw-stream/index");
      return mod.rawStreamPlugin;
    });
  }
  if (!hasPlugin("scientific-waveform")) {
    registerPlugin("scientific-waveform", async () => {
      const mod = await import("./scientific/waveform");
      return mod.waveformPlugin;
    });
  }
  if (!hasPlugin("scientific-spectrogram")) {
    registerPlugin("scientific-spectrogram", async () => {
      const mod = await import("./scientific/spectrogram");
      return mod.spectrogramPlugin;
    });
  }
  if (!hasPlugin("scientific-psd-bands")) {
    registerPlugin("scientific-psd-bands", async () => {
      const mod = await import("./scientific/psd-bands");
      return mod.psdBandsPlugin;
    });
  }
}
