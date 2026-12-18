/**
 * Spectrogram config validation, colormaps and the WebGL2 surface (with a
 * recording fake GL context; real GL is exercised by Chromium Playwright).
 */
import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SPEC_CONFIG,
  SPECTROGRAM_CONFIG_FIELDS,
  divergingColor,
  sequentialColor,
  validateSpecConfig,
} from "./spectrogram-config";
import { SpectrogramWebglSurface } from "./spectrogram-gl";

describe("spectrogram config", () => {
  it("falls back to defaults for garbage and clamps numerics", () => {
    expect(validateSpecConfig(null)).toEqual(DEFAULT_SPEC_CONFIG);
    const cfg = validateSpecConfig({
      windowSamples: "999",
      hopSamples: "64",
      detrend: "none",
      scaleMode: "linear",
      signedScaleMode: "linear_signed",
      minDb: -500,
      maxDb: Number.NaN,
      pMax: 9999,
    });
    expect(cfg.windowSamples).toBe("512");
    expect(cfg.hopSamples).toBe("64");
    expect(cfg.detrend).toBe("none");
    expect(cfg.minDb).toBe(-80);
    expect(cfg.maxDb).toBe(30);
    expect(cfg.pMax).toBe(500);
  });

  it("keeps maxDb above minDb", () => {
    const cfg = validateSpecConfig({ minDb: 0, maxDb: -10 });
    expect(cfg.maxDb).toBeGreaterThan(cfg.minDb);
  });

  it("maps scale values to bounded RGB colours", () => {
    for (const t of [-1, 0, 0.5, 1, 2]) {
      for (const c of sequentialColor(t)) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(255);
      }
    }
    expect(divergingColor(0)).toEqual([245, 245, 245]);
    expect(divergingColor(1)[0]).toBe(245);
    expect(divergingColor(-1)[2]).toBe(245);
    expect(SPECTROGRAM_CONFIG_FIELDS.length).toBeGreaterThan(5);
  });
});

function fakeGl(opts: { compileOk: boolean; linkOk: boolean }) {
  const calls: string[] = [];
  const loseContext = vi.fn();
  const record = (name: string): object => {
    calls.push(name);
    return {};
  };
  const gl = new Proxy(
    {},
    {
      get: (_t, prop: string): unknown => {
        if (prop === "getShaderParameter") return () => opts.compileOk;
        if (prop === "getProgramParameter") return () => opts.linkOk;
        if (prop === "getExtension") return () => ({ loseContext });
        if (/^[A-Z_0-9]+$/.test(prop)) return 1;
        return () => record(prop);
      },
    },
  ) as unknown as WebGL2RenderingContext;
  return { gl, calls, loseContext };
}

describe("SpectrogramWebglSurface", () => {
  it("builds the pipeline, draws a textured quad and disposes cleanly", () => {
    const { gl, calls, loseContext } = fakeGl({
      compileOk: true,
      linkOk: true,
    });
    const surface = new SpectrogramWebglSurface(gl, 4, 2);
    surface.draw(new Uint8Array(4 * 2 * 4), 10, 5);
    expect(calls).toContain("texSubImage2D");
    expect(calls).toContain("drawArrays");
    surface.dispose(true);
    expect(calls).toContain("deleteTexture");
    expect(loseContext).toHaveBeenCalledTimes(1);
    surface.draw(new Uint8Array(32), 1, 1);
  });

  it("does nothing when shaders fail to compile or link", () => {
    for (const opts of [
      { compileOk: false, linkOk: true },
      { compileOk: true, linkOk: false },
    ]) {
      const { gl, calls } = fakeGl(opts);
      const surface = new SpectrogramWebglSurface(gl, 4, 2);
      surface.draw(new Uint8Array(32), 1, 1);
      expect(calls).not.toContain("drawArrays");
      surface.dispose(false);
    }
  });
});
