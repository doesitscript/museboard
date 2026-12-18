# Engine & Control Route Recommendation (VC-04 / W05 → W06)

This recommendation synthesizes measured evidence across two structurally distinct stock presets from `butterchurn-presets@2.4.7` on `butterchurn@2.6.7` (`gitHead d90f271be02969d8f16a3ed6b6960c971da6eff9`):

1. **`_Mig_085`**: 2 custom waves (`point_eqs_str`), custom GLSL `warp` + `comp` shaders, no `pixel_eqs`, no custom shapes.
2. **`Zylot - Star Ornament`**: 4 custom shapes (including textured additive satellites), per-vertex `pixel_eqs`, default `warp`/`comp`, no custom waves.

## Route Comparison

| Criterion | Route A: Adapt installed `butterchurn@2.6.7` (JS closure injection) | Route B: Upgrade Butterchurn (`fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e` / WASM v3) | Route C: Replace Butterchurn engine |
| --- | --- | --- | --- |
| **Public vs internal seam** | Uses **public** `createVisualizer` + `loadPreset(presetObj, 0)` with JS `init_eqs`/`frame_eqs`/`pixel_eqs`/`waves[i]`/`shapes[i]` closures. Zero `node_modules/` edits. | Requires upgrading package + handling WASM equation compilation (`milkdrop-eel-to-wasm`); breaks direct JS closure injection unless rewritten via `reg*`/`q*` or fork. | Full custom WebGL2 renderer; loses Milkdrop/Butterchurn shader & preset ecosystem. |
| **Independent per-preset authoring** | **Verified on both presets:** `_Mig_085` supports two genuinely distinct mappings (`R02/R01` vs `R05/R03`); `Zylot - Star Ornament` supports an independent `shapes` + `pixel_eqs` mapping over shared Float64 features. | Source inspection only: adds deterministic seed support, not arbitrary EEG feature bindings by itself. | Full control by design, high implementation/maintenance cost. |
| **Multi-pane & cross-preset isolation** | **Verified (`stateDiff = 0`, `imageMape = 0`):** closures bind strictly per `Visualizer` instance; no shared `Math.random()` when `blendTime = 0` and shaders are noise-free. | Upstream global RNG changes (`Math.random` override/seed) must be audited carefully for cross-pane interference. | Isolated by instance, requires custom WebGL context/resource management. |
| **Determinism & cadence invariance** | **Verified (`MAPE = 0` on extra ticks/gaps; `MAPE = 0` on fresh replay):** host-gated `render({ audioLevels: NEUTRAL, elapsedTime: 1/30 })` eliminates FPS-coupled `calcTimeAndFPS` and `AudioLevels.longAvg` AGC. | Still requires host-gated `render()` and neutral audio buffers to avoid `longAvg` and FPS drift. | Deterministic by construction. |
| **Known limitation: GLSL shader noise/time** | **Cannot override GLSL `sampler_noise_*`, `rand_frame`, `rand_preset`, or `time` inside custom `warp`/`comp` shaders via closures alone.** Verified absent in `_Mig_085` and `Zylot - Star Ornament`, but present in many other catalog presets (e.g. `Royal Mashup 220`). | Seeds `rand_frame`/`rand_preset`/noise textures, which only makes randomness seeded rather than EEG-derived (`VC-01` rejects seed-only decoration). | No hidden shader randomness. |

## Recommendation for W06 Integration Design

**Recommend: Route A — Adapt installed `butterchurn@2.6.7` via public `loadPreset` JS closures + host-side Float64 feature/state engine + explicit preset-audit allowlist.**

1. **Retain & adapt `butterchurn@2.6.7`** without upgrading to WASM v3 or replacing the engine yet: Route A preserves genuine Milkdrop geometry, `pixel_eqs`, shapes, waves, and shaders with zero `node_modules/` patches, zero new runtime dependencies, complete multi-pane isolation, and exact fresh-run WebGL2 reproducibility (`MAPE = 0`).
2. **Enforce an explicit preset compliance gate in W06/W09:** Every supported Butterchurn preset must pass static + runtime audit (no unmuted `sampler_noise_*`, `rand_frame`, `rand_preset`, `time` shader uniforms, `baseVals.warp`, `baseVals.wave_a`, or `blendTime > 0`) and declare its own versioned mapping contract. Presets with custom-shader randomness/time must either have their GLSL shaders explicitly adapted/stripped with provenance or remain marked unsupported in W09 rather than silently retaining uncontrolled decorative noise.
3. **Keep production `frontend/src/visualization/plugins/butterchurn/` untouched during W05:** Promote the host-side source-time feature/state engine + closure-adapter pattern into MuseBoard's visualization plugin architecture in **W06/W07**, preserving DOE-96 inactivity guards and existing capture/replay contracts.
