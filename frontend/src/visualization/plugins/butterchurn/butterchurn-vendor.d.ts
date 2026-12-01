/**
 * Minimal strict TypeScript module declarations for pinned upstream packages:
 * - butterchurn@2.6.7 (MIT, gitHead d90f271be02969d8f16a3ed6b6960c971da6eff9,
 *   https://github.com/jberg/butterchurn)
 * - butterchurn-presets@2.4.7 (MIT, https://github.com/jberg/butterchurn-presets)
 *
 * Kept strictly plugin-local under plugins/butterchurn/ so core MuseBoard
 * contracts remain engine-independent (F01).
 */

declare module "butterchurn" {
  export interface ButterchurnAudioLevelsInput {
    readonly timeByteArray: Uint8Array;
    readonly timeByteArrayL: Uint8Array;
    readonly timeByteArrayR: Uint8Array;
  }

  export interface ButterchurnRenderOptions {
    readonly audioLevels: ButterchurnAudioLevelsInput;
    readonly elapsedTime: number;
  }

  export interface ButterchurnVisualizerHandle {
    setRendererSize(width: number, height: number): void;
    loadPreset(
      preset: Readonly<Record<string, unknown>>,
      blendTime?: number,
    ): void;
    render(options: ButterchurnRenderOptions): void;
  }

  export interface ButterchurnCreateOptions {
    readonly width: number;
    readonly height: number;
    readonly pixelRatio?: number;
    readonly textureRatio?: number;
  }

  export interface ButterchurnFactory {
    createVisualizer(
      audioContext: null,
      canvas: HTMLCanvasElement,
      options: ButterchurnCreateOptions,
    ): ButterchurnVisualizerHandle;
  }

  const butterchurn: ButterchurnFactory & {
    readonly default?: ButterchurnFactory;
  };
  export default butterchurn;
}

declare module "butterchurn-presets" {
  export type ButterchurnPresetMap = Readonly<
    Record<string, Readonly<Record<string, unknown>>>
  >;

  export interface ButterchurnPresetsFactory {
    getPresets(): ButterchurnPresetMap;
  }

  const butterchurnPresets: ButterchurnPresetsFactory & {
    readonly default?: ButterchurnPresetsFactory;
  };
  export default butterchurnPresets;
}
