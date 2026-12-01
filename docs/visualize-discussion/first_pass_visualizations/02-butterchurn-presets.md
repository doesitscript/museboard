# First-Pass Visualization 02 — `Butterchurn Preset Engine` (Exploratory Presets)

> **Plugin ID:** `butterchurn` (`pluginVersion: "1.0.0"`, `contractVersion: 1`, `configSchemaVersion: 1`)
> **Mode:** `exploratory` (hundreds of switchable MilkDrop2 presets via stock `butterchurn@2.6.7` @ `d90f271be02969d8f16a3ed6b6960c971da6eff9` + `butterchurn-presets@2.4.7`, MIT)
> **User Input Slots → Delivery Slots (`UD-02`):** 2 user slots (`left`, `right`, `acceptedKinds: ["time_series"]`, `acceptedUnits: ["uV"]`, `channelArity: "single"`, with swap `⇄`; both slots may bind independently to the same or different recordings/sessions) → 2 direct delivery slots (`left`, `right`, `mode: "direct"`, each preserving its own `ChannelProjectionSpec` & stable `subscriptionKey` via `POST /api/visualization/leases` with host-minted `acquisition_token`; switching only `left` to another channel on the same stream reuses the backend lease and resets only `left` without disturbing `right`). Inputs from the **same capture** (raw or derived) share one capture-time cursor over their common overlapping window (disjoint windows or conflicting offsets are rejected as incompatible while preserving user selections); inputs from **different captures** retain independent starting origins (`A10/B35 → A15/B40`) at one uniform playback rate across all inputs (default `1.0x`, non-original rates disclosed in `ⓘ`; exploratory cross-recording mixing is explicitly disclosed as `not shared_clock`). Each input's source, channel/projection, selected window, original/current timestamps, derived lineage, and attached persisted markers/tags are inspectable from `ⓘ`.
> **Resident GPU Budget:** `gpuContextsRequired: 1` (`gpuContextKind: "webgl2"`)
> **SDK Reference:** [`SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md`](../SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md) · [`02-butterchurn.md`](../research_comparison/02-butterchurn.md)

---

## 1. Purpose & Uniqueness

Provides **hundreds of switchable GPU-accelerated visual presets** inside MuseBoard's React UI from a single stock package (`No-Major-Rewrite Policy`). All presets share Butterchurn's single MilkDrop2 WebGL2 runtime, so one plugin-local adapter (`plugins/butterchurn/adapter.ts`) unlocks the entire preset library without polluting MuseBoard's engine-independent core contracts (`F01`).

- **Why it has unique properties:** The only first-pass engine consuming **adapter-local 1,024-byte quantized stereo waveforms (`timeByteArray`, `timeByteArrayL`, `timeByteArrayR`)**, running stock `butterchurn@2.6.7`'s internal FFT + `AudioLevels` (`bass`/`mid`/`treb`/`*_att`), and executing MilkDrop2 GPU warp/composite feedback shaders.

---

## 2. Source-Verified Integration Path (`C2-F`, `F06`) & Core Calculations

**Selected Integration (Option A — verified against published `butterchurn@2.6.7` @ `d90f271be02969d8f16a3ed6b6960c971da6eff9`):** Feed full **1,024-byte** fixed-scaled EEG waveforms directly via `visualizer.render({ audioLevels: { timeByteArray, timeByteArrayL, timeByteArrayR }, elapsedTime })` inside `frontend/src/visualization/plugins/butterchurn/adapter.ts`.

- **Exact 1,024-byte buffer requirement (`C2-F`):** `audioProcessor.js` allocates **1,024 input bytes** per mono/L/R array (deriving 512 stereo display samples internally). Passing only 512 bytes leaves the upper half stale. `adapter.ts` maintains a full **1,024-sample (`4.0 s` @ `256 Hz`) rolling ring** per slot and explicitly **center-pads unfilled leading bytes with `128` (`0 µV` neutral silence)** during initial warmup or immediately after `reset(ResetEvent)`!
- **Pause, stale-input, pause-resize & ingest/render separation (`C2-F`, `C3-D`, `F11`, `F13`):** `renderer.js` checks `if (elapsedTime)`, so passing `elapsedTime: 0` triggers **wall-clock fallback** (source-verified per `C2-F`). `ButterchurnRendererInstance` therefore separates:
  - **`ingest(DataIngestEvent)`:** Appends each arriving projected batch (`1 <= N <= 64`) into the matching slot's 1,024-byte ring buffer **exactly once** (so 60 RAF ticks over 4 batches NEVER duplicate samples; continues while `suspended_hidden`).
  - **`render(RenderTickState)`:** Runs at `maxFps` ONLY when `active && !tick.paused && !tick.isStaleInput`, calling `visualizer.render({ audioLevels, elapsedTime: Math.max(1e-4, tick.hostDeltaSec) })` (single speed rule: never multiplied by playback `speed` again!). When `paused` or `isStaleInput` (`> 5 s` without live EEG), calls **`visualizer.render(...)` ZERO times**. Discloses that stock Butterchurn advances internal time via an FPS estimate rather than exact sample-timestamp assignment.
  - **Pause-Resize Frozen-Snapshot Policy (`F13`):** Because stock `butterchurn@2.6.7` uses a non-preserved WebGL2 backing store (`preserveDrawingBuffer: false`), resizing the WebGL canvas while paused would clear the visible image unless a hidden render step were called (which is forbidden). On transition into `paused` or `isStaleInput`, capture a lightweight 2D snapshot canvas synchronously after the last active frame and display it as the paused overlay; on `resize(w, h, dpr)` while paused, CSS-scale the frozen 2D snapshot cleanly and defer `setRendererSize(pendingWidth, pendingHeight)` until resume (`0` `visualizer.render()` calls while paused).
- **No seed support (`C2-F`):** `noise.js` and `presetEquationRunner.js` call global `Math.random()` with no public seed API. Therefore **`capabilities.supportsSeed: false`**; MuseBoard does **NOT** expose fake Restart Seed controls, does **NOT** globally monkey-patch `Math.random`, and does **NOT** promise seeded or bit-exact Butterchurn visual replay.
- **No backend FFT / AGC injection (`F06`):** Stock Butterchurn still executes its internal FFT and `AudioLevels.updateAudioLevels()` (`longAvg` AGC + `*_att` smoothing). Do **NOT** claim calibrated backend PSD injection or AGC disabling on stock Butterchurn!

| Step | Formula / Operation | Where Executed | Effective Runtime Status |
| :--- | :--- | :--- | :--- |
| **Fixed linear 1,024-byte scaling (Adapter-Local)** | $b[n] = \text{clamp}(\text{round}(128 + \frac{x[n] - \bar{x}}{V_{\text{ref}}} \cdot 127),\ 0,\ 255)$ over 1,024-sample rolling buffer (`128` warmup pad on reset/init); counts clipped samples (`\|x - \bar{x}\| > V_{\text{ref}}`). Quantization error `≤ ±0.5 LSB` (`±V_{\text{ref}}/254`). | Plugin-local `plugins/butterchurn/adapter.ts` | **User-adjustable via `configFields`** (`vRefUv` default `100 µV`, `detrendConstant` default `true`) |
| **Mono mix derivation** | `timeByteArray[n] = round((timeByteArrayL[n] + timeByteArrayR[n]) / 2)` (1,024 bytes) | Plugin-local `adapter.ts` | Automatic from `left` & `right` slots |
| **Internal FFT & 3-band levels (Stock Engine)** | Stock `fft.timeToFrequencyDomain` + `AudioLevels.updateAudioLevels()` (`bass`/`mid`/`treb`, `*_att`, running `longAvg` AGC) | Stock `butterchurn@2.6.7` (unmodified) | **Engine-internal — ALWAYS ACTIVE** (read-only UI disclosure + RED `ⓘ` caveats; **NO fake OFF toggle!**) |
| **Active stepping vs. pause/stale gating** | `ingest()` appends unique samples once/batch; active `render(tick)` calls `visualizer.render({ audioLevels, elapsedTime: Math.max(1e-4, tick.hostDeltaSec) })`; Paused or Stale (`> 5 s`): **0 `visualizer.render()` calls** | `ButterchurnRendererInstance` | Zero sample duplication across 60 FPS ticks; stops cleanly on pause/stale; active timing uses stock FPS estimate (RED caveat) |
| **GPU warp & composite shaders** | Preset EEL equations + WebGL2 shaders + unseeded `Math.random()` noise | Stock `butterchurn@2.6.7` WebGL2 | Governed by `GpuContextLeasePool` (`suspended_hidden` vs `evicted_budget`) and `webglcontextlost` recovery |

---

## 3. Property Inventory Table & Capabilities (`C2-A`, `C2-F`, `UD-01a`)

Declared `capabilities`: `gpuContextKind: "webgl2"`, `gpuContextsRequired: 1`, `supportsFixedScaling: true`, `supportsDetrend: true`, **`supportsDynamicNormalizationToggle: false`**, **`supportsSmoothingToggle: false`**, `supportsPresetCatalog: true`, **`supportsSeed: false`**, `engineInternalEffects: ["stock_internal_fft_audio_buckets", "stock_audio_levels_long_avg_agc", "stock_audio_levels_att_smoothing", "stock_fps_estimated_clock", "stock_unseeded_math_random"]`.
Declared `configFields`: `vRefUv` (`number`, `10–500`, `µV`), `detrendConstant` (`boolean`), `blendSeconds` (`number`, `0–5`, `s`), `maxFps` (`enum`: `60` | `30` | `15`).

| Adapter / SDK Property | Engine Symbol (`2.6.7` @ `d90f271b`) | Type & Size | Class | Effective Control in Settings Drawer |
| :--- | :--- | :--- | :---: | :--- |
| `left` (`time_series`, µV) | `audioLevels.timeByteArrayL` | `Uint8Array[1024]` `[0..255]` | **`MECHANICAL`** | `Slot A (Left)` picker + `vRefUv` + `detrendConstant` + clip counter |
| `right` (`time_series`, µV) | `audioLevels.timeByteArrayR` | `Uint8Array[1024]` `[0..255]` | **`MECHANICAL`** | `Slot B (Right)` picker + Swap (`⇄`) |
| `bc.spectrum.internal_fft` | Internal `fft.timeToFrequencyDomain` | Internal FFT over 1,024 bytes | **`MECHANICAL`** *(engine-internal)* | Read-only disclosure (verify true Hz in Scientific PSD/Spectrogram) |
| `bc.bands.internal_levels` | Internal `bass`, `mid`, `treb`, `*_att`, `longAvg` | Internal floats | **`NO_DIRECT_EQUIVALENT`** *(engine-internal)* | **Read-only disclosure: `Engine-internal AGC & smoothing active (stock 2.6.7)`** — zero fake toggles |
| `bc.clock` & `bc.random` | `render({ elapsedTime })` (`> 0` only), `Math.random()` | `float` / unseeded PRNG | **`ENGINE_INTERNAL`** | Playback transport stops `render()` on pause; **read-only disclosure: `Unseeded exploratory visuals (supportsSeed: false)`** |

---

## 4. Hover / Clickable `ⓘ` Mapping Info (Strictly One Line per Item)

| Severity | Single-Line Popover Item |
| :---: | :--- |
| Normal | `Left / Right Input → AF7 & AF8 (1,024-sample µV ÷ 100 µV fixed, Detrend ON, 0 clips)` |
| Normal | `Playback → Active stepping stopped cleanly on pause (max 60 fps)` |
| **RED (`caveat`)** | `Stock engine AGC (longAvg) & smoothing always active — conceals µV amplitude ratios` |
| **RED (`caveat`)** | `Stock internal FFT uses audio-bucket splits — verify true Hz in PSD or Spectrogram` |
| **RED (`caveat`)** | `Unseeded Math.random() & FPS-estimated clock — exploratory visuals are not seed-reproducible` |
| **RED (`caveat`)** | `8-bit waveform quantization (0..255, ±0.5 LSB) — use Scientific panes for exact µV` |
| **RED (`caveat`)** | `Contact quality unverified (N14) · Sample-relative clock uncalibrated (N13)` |

---

## 5. Multi-Instance Lifecycle, Cross-Mapping & Deprecation

- **Independent instances & post-restoration recreation (`C2-D`, `C2-E`, `F11`):** Synchronous `createInstance()` creates isolated per-pane wrappers; `GpuContextLeasePool` grants a resident GPU lease before cancellable `mount(container, signal)`; `reset(ResetEvent)` clears the 1,024-byte buffers back to center byte `128`; hidden tabs enter `suspended_hidden` (context resident) or `evicted_budget` (disposed via `dispose()` + `WEBGL_lose_context`); on `webglcontextrestored`, because direct `visualizer.render()` on the old instance silently draws `0` non-zero pixels (Phase 0 `F11` finding), the pane MUST recreate a fresh `<canvas>` + `butterchurn.createVisualizer(null, canvas, opts)`, re-apply `setRendererSize(...)` and `loadPreset(activePreset, 0)`, and reset the 1,024-byte ring to `128`; `dispose()` is strictly idempotent.
- **Cross-mapping:** Consumes the exact same `TimeSeriesFrame` shown in [`01-none-raw-stream.md`](01-none-raw-stream.md) and [`03-scientific-waveform.md`](03-scientific-waveform.md), and can also bind `waveform_residual` (`B − A`) from [`06-dual-source-comparison-delta.md`](06-dual-source-comparison-delta.md).
- **Deprecation / removal:** Isolated strictly under `frontend/src/visualization/plugins/butterchurn/`; deleting that folder, its single `registry.ts` line, and `butterchurn`/`butterchurn-presets` leaves all other plugins, contracts, and captures intact (saved experiments render `PlaceholderPane`).
