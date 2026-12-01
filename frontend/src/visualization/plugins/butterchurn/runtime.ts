/**
 * Lazy dynamic import() loader for stock butterchurn@2.6.7 and
 * butterchurn-presets@2.4.7 (Phase 4 code-splitting boundary).
 *
 * Neither butterchurn nor butterchurn-presets is statically imported anywhere
 * in MuseBoard; both are fetched on demand only when a Butterchurn pane mounts,
 * keeping the main bundle free of the ~1.5 MB preset payload.
 */

export interface ButterchurnAudioLevels {
  readonly timeByteArray: Uint8Array;
  readonly timeByteArrayL: Uint8Array;
  readonly timeByteArrayR: Uint8Array;
}

export interface ButterchurnVisualizer {
  setRendererSize(width: number, height: number): void;
  loadPreset(
    preset: Readonly<Record<string, unknown>>,
    blendTime?: number,
  ): void;
  render(options: {
    readonly audioLevels: ButterchurnAudioLevels;
    readonly elapsedTime: number;
  }): void;
}

export interface ButterchurnEngineModule {
  readonly createVisualizer: (
    audioContext: null,
    canvas: HTMLCanvasElement,
    options: {
      readonly width: number;
      readonly height: number;
      readonly pixelRatio?: number;
      readonly textureRatio?: number;
    },
  ) => ButterchurnVisualizer;
  readonly getPresets: () => Readonly<
    Record<string, Readonly<Record<string, unknown>>>
  >;
}

export type ButterchurnEngineLoader = () => Promise<ButterchurnEngineModule>;

let cachedEnginePromise: Promise<ButterchurnEngineModule> | null = null;

export function loadButterchurnEngine(): Promise<ButterchurnEngineModule> {
  cachedEnginePromise ??= Promise.all([
    import("butterchurn"),
    import("butterchurn-presets"),
  ])
    .then(([bcMod, presetsMod]) => {
      const bc = bcMod.default.default ?? bcMod.default;
      const bp = presetsMod.default.default ?? presetsMod.default;
      const mod: ButterchurnEngineModule = {
        createVisualizer: (ctx, canvas, opts) =>
          bc.createVisualizer(ctx, canvas, opts),
        getPresets: () => bp.getPresets(),
      };
      return mod;
    })
    .catch((err: unknown) => {
      cachedEnginePromise = null;
      throw err;
    });
  return cachedEnginePromise;
}
