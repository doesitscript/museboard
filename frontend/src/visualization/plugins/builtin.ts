/**
 * Builtin Phase 3–5 visualization plugin registrations (01, 02, 03, 04, 05, 06).
 *
 * Plugin 02 (Butterchurn) is registered lazily and dynamically imports stock
 * butterchurn + butterchurn-presets only on mount so the main bundle stays free
 * of the ~1.5 MB preset payload.
 */

import { hasPlugin, registerPlugin } from "../registry";

export const PHASE3_PLUGIN_IDS = [
  "raw-stream",
  "scientific-waveform",
  "scientific-spectrogram",
  "scientific-psd-bands",
] as const;

export const PHASE4_PLUGIN_IDS = [...PHASE3_PLUGIN_IDS, "butterchurn"] as const;

export const PHASE5_PLUGIN_IDS = [
  ...PHASE4_PLUGIN_IDS,
  "scientific-dual-delta",
] as const;

export function ensureBuiltinPluginsRegistered(): void {
  if (!hasPlugin("raw-stream")) {
    registerPlugin("raw-stream", async () => {
      const mod = await import("./raw-stream/index");
      return mod.rawStreamPlugin;
    });
  }
  if (!hasPlugin("butterchurn")) {
    registerPlugin("butterchurn", async () => {
      const mod = await import("./butterchurn/index");
      return mod.butterchurnPlugin;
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
  if (!hasPlugin("scientific-dual-delta")) {
    registerPlugin("scientific-dual-delta", async () => {
      const mod = await import("./scientific/dual-delta");
      return mod.dualDeltaPlugin;
    });
  }
}
