# EEG to Butterchurn: shared conversion, different visual programs

**Binding requirement VC-01:** All visualization transformations must be data/event-driven, traceable and repeatable. See [VISUALIZATION-CONTRACT.md](VISUALIZATION-CONTRACT.md). Descriptions of existing randomness/time effects below document limitations, not acceptable final behavior. Research and implementation compliance remain open.

Read [CLARIFICATIONS.md](CLARIFICATIONS.md) for a plain-language Hann/Welch explanation, ten real preset examples, scientific control examples and what reproducibility means in the current app.

## What the repeated information means

**All 100 presets in the installed default Butterchurn catalog share MuseBoard's EEG input conversion and the stock engine's audio feature calculation. They do not all interpret those values the same way.** A preset is a visual program: equations, waveform modes, custom waves/shapes, shaders and feedback settings. It can change which computed values affect geometry, color, motion and texture. Selecting a preset does not select a new EEG preprocessing algorithm.

“Stock engine AGC (longAvg) & smoothing always active” is a hard-coded engine disclosure from `describeButterchurnMapping()` in [config.ts](../../../frontend/src/visualization/plugins/butterchurn/config.ts). It is not an inspection of the currently selected preset. Consequently, it stays unchanged. “Always active” describes shared engine processing; it does **not** establish that every visible element uses the normalized bands, or that every preset has the same additional smoothing. Some waveform routes bypass the band normalization. Some preset branches depend on time, noise or previous pixels.

This is a source inspection report, not a measurement of each preset's EEG sensitivity or a repeatability guarantee. It maps the code actually installed: `butterchurn@2.6.7`, engine gitHead `d90f271be02969d8f16a3ed6b6960c971da6eff9`, and `butterchurn-presets@2.4.7`. The full default catalog has **100** entries; other installed optional preset packs are not loaded by MuseBoard's `getPresets()` call. No microphone, audio playback or sonification is created by this integration: “audio” names below describe arrays and visualizer feature conventions.

## 1. Whole route and branch boundary

```mermaid
flowchart TD
    Live["Decoded live EEG samples"] --> Frames["Typed time-series frames: values, channels, clocks, epoch"]
    Saved["Saved EEG replay, paced by replay controls"] --> Frames
    Frames --> Projection["Select one channel per left/right slot"]
    Projection --> Ring["Independent 1024-sample rolling buffers"]
    Ring --> Pack["Optional mean subtraction; fixed scale; quantize; mono mix"]
    Pack --> Engine["Shared stock engine: waveform arrays and equalized FFT"]
    Engine --> Bands["Mono bucket sums; normalization; temporal smoothing"]
    Engine --> Waves["Stereo waveform or stereo FFT arrays"]
    Bands --> Program["Selected preset equations and shaders"]
    Waves --> Program
    Time["Engine time, frame, random values, prior image"] --> Program
    Program --> Image["WebGL image, optional preset transition blend"]
```

The split between EEG processing and visual interpretation happens inside the engine after the shared arrays and band features are available. Presets can also add their own transformations on top of those features.

## 2. Acquisition/replay to framed samples

```mermaid
flowchart LR
    A["Live decoded EEG or private saved sample records"] --> B["ContiguousBatchAccumulator"]
    B --> C["Split batches at continuity/channel/timing breaks"]
    C --> D["TimeSeriesFrame: rows in µV plus sampleRateHz and time metadata"]
    D --> E["Event bus, stream subscription and WebSocket delivery"]
    E --> F["Frontend stream-manager routes by source/output/epoch"]
```

[contracts.py](../../../backend/visualization/contracts.py), [event_bus.py](../../../backend/visualization/event_bus.py), [sources.py](../../../backend/visualization/sources.py), [api.py](../../../backend/visualization/api.py) and [stream-manager.ts](../../../frontend/src/visualization/stream-manager.ts) define this seam. Batches are bounded at 64 samples. Replay changes delivery pace, pause, seek and loop behavior; it does not convert saved EEG into a real-time hardware measurement. Missing/ended/error input has status semantics in addition to values. Physical sample timing, contact and units validation remain separate gates.

## 3. Channel selection and left/right binding

```mermaid
flowchart TD
    B["User source binding"] --> P{"Valid single-channel projection?"}
    P -->|yes| C["Keep selected channel ID"]
    P -->|no| F["Fallback: AF7 left, AF8 right"]
    C --> D["Project rows by exact channel ID"]
    F --> D
    D --> L["Left stream: one µV value per sample"]
    D --> R["Right stream: one µV value per sample"]
```

[Butterchurn index.ts](../../../frontend/src/visualization/plugins/butterchurn/index.ts) requests direct time-series subscriptions, not a mandatory backend Welch transform. Left is required; right is optional in the descriptor. The resolver uses `rightBinding = userBindings.right ?? leftBinding`: when no distinct right binding exists, it reuses the left source binding. If that binding already selects one valid channel, it preserves that channel for both; AF7/AF8 are fallback projections, not a guarantee of different physical channels. The displayed source/channel configuration determines the actual pair. [projectTimeSeriesFrame()](../../../frontend/src/visualization/math/scaling.ts) projects by channel ID; missing channels throw rather than silently selecting a position. The renderer takes the first projected column (`row[0]`). No preset-specific channel selection occurs.

## 4. Rolling history and warmup

```mermaid
flowchart LR
    A["New projected samples"] --> B["Replace non-finite values with zero"]
    B --> C["Append to independent left/right Float64 rings"]
    C --> D["Keep latest 1024 samples; oldest values overwritten"]
    D --> E["Pack chronological order; prepend byte 128 while filling"]
```

[adapter.ts](../../../frontend/src/visualization/plugins/butterchurn/adapter.ts) owns this state. At a nominal 256 samples/s, a full ring spans four seconds of sample history; it is repacked on render ticks, not consumed once as fresh sound. There is no EEG-to-44.1-kHz resampling step. A reset clears relevant history. Neutral padding is excluded from the mean of the real samples.

## 5. Optional constant detrend

```mermaid
flowchart LR
    A["Filled samples in one ring"] --> B{"Constant Detrend enabled?"}
    B -->|yes| C["Compute mean of currently filled samples"]
    B -->|no| D["Offset equals zero"]
    C --> E["Subtract offset from each sample during packing"]
    D --> E
```

Default: enabled. This removes a window's constant offset. It is not a notch filter, artifact rejection, frequency-band extraction or a validated contact-quality correction. Moving the window changes its mean. Left and right are detrended separately.

## 6. Fixed scale, clipping and 8-bit quantization

```mermaid
flowchart LR
    A["Sample minus offset, in µV"] --> B["Divide by V_ref: default 100 µV"]
    B --> C["raw byte = 128 + 127 times normalized value"]
    C --> D["Clamp to 0..255; count values outside range"]
    D --> E["Round to integer byte"]
```

Exact formula: `q = round(clamp(128 + 127 * (x - mean) / V_ref, 0, 255))`. [quantizeToUint8()](../../../frontend/src/visualization/math/scaling.ts) supplies the implementation. With detrend off and V_ref=100 µV, -100, 0 and +100 µV become 1, 128 and 255. One byte step is about 0.787 µV; unclipped rounding error is at most half that step. The endpoints are slightly asymmetric around byte 128. Values beyond the byte range lose amplitude information. V_ref changes the conversion for every preset; a preset switch does not change V_ref. This fixed mapping is followed by other engine/preset processing, so it does not guarantee proportional final brightness or movement.

## 7. Stereo and mono packing

```mermaid
flowchart TD
    L["Left 1024 unsigned bytes"] --> M["Mono byte at each index = round of left plus right divided by two"]
    R["Right 1024 unsigned bytes"] --> M
    L --> O["audioLevels: timeByteArrayL, timeByteArrayR, timeByteArray"]
    R --> O
    M --> O
```

The engine gets all three arrays. Mono mixing can cancel opposing signals. An unfilled right buffer is neutral 128, so its average with a non-neutral left reduces mono deviation. Buffers from different selected streams are packed by index; this adapter does not perform a new cross-source clock alignment. A two-source scientific comparison is a separate pipeline.

## 8. Engine signed samples, smoothing and downsampling

```mermaid
flowchart TD
    A["Three unsigned 1024-byte arrays"] --> B["Subtract 128: signed values"]
    B --> M["Mono signed 1024-array"]
    B --> S["Left and right signed 1024-arrays"]
    S --> T["Average each sample with previous sample into Int8 temporary arrays"]
    T --> U["Keep even indices: 512 stereo time samples"]
    S --> FFT["Full-width stereo FFT input"]
    M --> FFT
    U --> W["Basic/custom waveform geometry input"]
```

Stock `AudioProcessor.processAudio()` does the neighbor average and 2:1 reduction on the **stereo time-waveform path**. Its Int8 storage adds truncation. The FFT uses the original full-width signed arrays, not these 512 smoothed time arrays. Calling all these paths “the same smoothing” would hide a real distinction.

## 9. FFT magnitude and engine frequency equalization

```mermaid
flowchart LR
    A["1024 signed samples: mono, left, right separately"] --> B["1024-point FFT"]
    B --> C["Magnitude: square root of real squared plus imaginary squared"]
    C --> D["Keep 512 bins"]
    D --> E["Multiply bin k by -0.02 times log of 1 minus k divided by 512"]
    E --> F["freqArray, freqArrayL, freqArrayR"]
```

Stock `FFT(1024, 512, true)` enables frequency equalization. This is magnitude with frequency-dependent weighting, not calibrated Welch power density in µV²/Hz; bin zero's equalization weight is zero. This stock method does not apply the scientific pane's Hann/Welch pipeline. Both mono band extraction and custom spectrum waves receive this weighting.

## 10. Audio buckets versus EEG frequency

```mermaid
flowchart TD
    A["Mono equalized FFT bins"] --> B["AudioLevels assumes 44100 Hz because AudioContext is null"]
    B --> C["Index boundaries calculated from nominal 20, 320, 2800, 11025 Hz"]
    C --> D["Sum bins 0..5: bass"]
    C --> E["Sum bins 6..63: mid"]
    C --> F["Sum bins 64..254: treb"]
    Real["EEG sample rate metadata"] -.->|not passed into stock bucket calculator| B
```

[renderer.ts](../../../frontend/src/visualization/plugins/butterchurn/renderer.ts) creates the engine with a null AudioContext. Stock AudioLevels consequently uses 44100/1024 ≈ 43.07 nominal Hz per bin, despite receiving EEG windows. Its start/stop formula rounds nominal frequency/binWidth and subtracts one; stops are exclusive.

For **uniform, contiguous 256-Hz EEG**, actual FFT bin spacing would be 0.25 Hz. The accessed centers are therefore 0–1.25 Hz for bass, 1.5–15.75 Hz for mid, and 16–63.5 Hz for treb. This is a conditional index calculation, not physical clock calibration or an integration-band definition. At another actual sample rate those ranges change; padding, gaps and the finite window affect interpretation. These names are **not delta/theta/alpha/beta/gamma**. EEG alpha can influence the engine's “mid” bucket under these assumptions. No explicit “alpha → color” mapping exists in this adapter.

## 11. Band smoothing and adaptive normalization

```mermaid
flowchart TD
    A["Immediate sum per mono bucket: imm"] --> B["Short average avg: attack/decay smoothing"]
    A --> C["Long average longAvg: adaptive reference"]
    A --> D["bass, mid, treb = imm divided by longAvg"]
    C --> D
    B --> E["bass_att, mid_att, treb_att = avg divided by longAvg"]
    C --> E
    C --> Z["If longAvg below 0.001: both outputs become 1"]
```

Stock AudioLevels starts averages at 1. At a reference 30 fps the short retention factor is 0.2 when input rises, 0.5 otherwise; long retention is 0.9 during the first 50 frames and 0.992 afterward. It adjusts these factors to estimated FPS (bounded 15–144 for this calculation). This responds to relative changes against history and can reduce sustained amplitude differences. It does not remove all EEG influence. The low-reference fallback of **1**, rather than zero, is another reason neutral input alone is not a reliable inactivity display. DOE-96 stops engine render calls when the pane is inactive.

The `_att` name means a smoothed/attenuated band feature here, not attention, a cognitive score or a physical EEG band. The generic disclosure is accurate about the shared calculation, but too broad if read as “every drawing is AGC-normalized.” Stereo waveform data does not pass through longAvg.

## 12. Preset programs consume different features

```mermaid
flowchart TD
    A["Normalized bands and smoothed bands"] --> Frame["Preset per-frame equations; persistent variables"]
    Frame --> Pixel["Preset per-vertex equations: zoom, rotation, warp coordinates"]
    Frame --> Shapes["Custom shapes: position, size, color, texture"]
    Time["Time, frame, FPS, random inputs"] --> Frame
    Time --> Pixel
    Wave["512 stereo time samples"] --> Basic["Basic waveform: mode, scale, smoothing, color, alpha"]
    Wave --> Choice{"Custom wave spectrum flag"}
    FFT["512 stereo FFT bins"] --> Choice
    Choice --> Points["Custom wave smoothing/scaling; value1 and value2; point equations"]
    Frame --> Basic
    Frame --> Points
    Pixel --> Render["Warp shader, feedback image, geometry, composite shader"]
    Basic --> Render
    Shapes --> Render
    Points --> Render
```

Preset selection changes the program loaded by `loadPreset()`. It does not rebind inputs or replace MuseBoard's adapter. Optional waves, shapes, shaders and blur texture use mean that downstream paths are not identical. Some values can be assigned and then overwritten or drawn at zero alpha. Static presence of `bass` or `value1` cannot prove a visible EEG effect; the catalog inventory labels references, not sensitivity.

## 13. Additional preset-specific smoothing and geometry

```mermaid
flowchart LR
    A["Basic time waveform"] --> B["Scale by wave_scale / 128"]
    B --> C["Recurrence controlled by preset wave_smoothing"]
    C --> D["Selected wave_mode draws geometry"]
    E["Custom wave chooses time or spectrum"] --> F["Forward and backward smoothing controlled by custom wave smoothing"]
    F --> G["Scale, sample count, channel separation"]
    G --> H["Point equations map value1/value2 to x/y/RGBA"]
```

These controls belong to presets and can differ. The engine's shared stereo neighbor smoothing, its mono band temporal smoothing, and each wave's smoothing are three distinct layers. The UI saying there is no global “disable smoothing” toggle does not imply that all preset values are identical. A shape may be entirely equation/time driven without using waveform geometry.

## 14. Feedback, shader effects and transitions

```mermaid
flowchart TD
    Prev["Previous rendered image"] --> Warp["Preset warp coordinates and warp shader"]
    Warp --> Blur["Optional requested blur textures"]
    Warp --> Draw["Draw motion vectors, shapes and waveforms"]
    Blur --> Draw
    Draw --> Comp["Preset composite shader and output effects"]
    Comp --> Screen["Screen image"]
    Draw --> Prev
    Old["Previous preset program during transition"] --> Blend["Blend old/new programs over configured duration"]
    New["New preset program"] --> Blend
    Blend --> Warp
```

Both previous image state and preset state matter. The transition default is 1.5 seconds. The diagram summarizes data dependencies: stock render ordering includes warp, optional blur passes, geometry, then screen composition; transition behavior mixes relevant old/new stages. It is not simply a palette applied to one universal static EEG picture.

## 15. Clock, randomness and inactivity

```mermaid
flowchart TD
    Tick["Host render tick"] --> Gate{"Fresh required inputs and running pane?"}
    Gate -->|no| Hold["No engine render call; retain frozen image and show inactive cues"]
    Gate -->|yes| Limit["Max FPS gate: 15, 30 or 60"]
    Limit --> Delta["Pass positive host elapsed seconds"]
    Delta --> Clock["Engine estimates FPS; advances time using 1 / FPS"]
    Clock --> Eq["Preset time/frame equations"]
    Random["Engine random values, noise textures and optional preset rand calls"] --> Eq
    History["Previous preset variables and image"] --> Eq
    Eq --> Image["Next image"]
```

[instance-freshness.ts](../../../frontend/src/visualization/instance-freshness.ts), [instance-types.ts](../../../frontend/src/visualization/instance-types.ts) and Butterchurn renderer enforce inactivity. No first input, pause, terminal/error/gap and stale required input stop stepping; silent cessation uses the existing five-second stale threshold. Frozen history remains visible with inactivity cues. A fresh pane can render repeatedly between EEG batches using its current rolling buffer.

Stock `calcTimeAndFPS()` uses supplied elapsed time to estimate FPS, but increments engine time by `1/fps`; it is not directly assigned the recording's sample position. `supportsSeed: false` is the current application contract. Same recording alone does not guarantee identical images. Full repeatability and attribution research remains in DOE-102.

## 16. Concrete contrasting presets from the screenshot

These are code paths, not observed screenshots or a ranking of EEG sensitivity.

### Royal Mashup 197 — waveform and band-driven state

```mermaid
flowchart LR
    W["Stereo waveform value2"] --> P["Custom point equations combine sample position, value2 and bass"]
    B["bass and bass_att"] --> P
    B --> F["Per-frame accumulated state; feature ratios"]
    F --> V["Per-vertex zoom and color decay variables"]
    T["Time"] --> P
    P --> I["Custom waves plus warp/composite feedback"]
    V --> I
```

Enabled custom waves use the default time-waveform mode. Their equations use `value2 * bass` and `bass_att` with sample position and time. Frame equations build state from band features; vertex equations change zoom using that state. It has custom warp and composite shader text. This routes EEG through both waveform and normalized-feature branches.

### Royal Mashup 220 — spectrum-enabled waves and band-modulated geometry

```mermaid
flowchart LR
    FFT["Stereo equalized FFT"] --> W["Custom waves declare spectrum = 1"]
    W --> P["Point program: several assignments; some overwritten"]
    Bands["mid_att, bass, treb"] --> P
    Bands --> Zoom["Per-vertex zoom limited by bass or treb"]
    T["Time"] --> P
    P --> Warp["Custom warp with noise texture and rand_frame"]
    Zoom --> Warp
```

The custom-wave declaration differs from 197. However one point program assigns a `value1/value2`-based volume and then overwrites volume with 0.2. It would be misleading to claim that expression alone proves visible waveform/spectrum influence. `mid_att` and the vertex bass/treb logic supply other static dependency evidence. Basic-wave alpha is set to zero by its frame equation despite a nonzero stored base value. This illustrates why the inventory cannot be treated as a sensitivity test.

### Geiss Desert Rose 2 — basic waveform plus time and band-triggered movement

```mermaid
flowchart LR
    W["Stereo time waveform"] --> Basic["Basic wave mode 2, scale 2.827, smoothing 0.09"]
    B["bass_att"] --> F["Threshold and residual-motion state in frame equations"]
    T["Time"] --> F
    T --> Color["Oscillating waveform colors"]
    Basic --> Out["Custom warp/composite; image feedback"]
    F --> Out
    Color --> Out
```

Its four custom-wave slots are disabled in base settings. The basic waveform is a separate live data path, and its frame equations combine time with bass-related state. Enabled custom waves are not required for a preset to display EEG-derived geometry.

### Aderrasi Potion of Spirits — basic waveform and vertex-level feature logic

```mermaid
flowchart LR
    W["Stereo time waveform"] --> Basic["Basic wave mode 5; smoothing 0.9; low stored alpha"]
    B["bass_att"] --> Vertex["Threshold and displacement state in per-vertex equations"]
    T["Time and vertex coordinates"] --> Vertex
    T --> Colors["Frame equations change colors and warp"]
    Vertex --> I["Default shader paths plus feedback"]
    Basic --> I
    Colors --> I
```

Its custom-wave slots are disabled and custom warp/comp strings are empty, unlike the preceding examples. It still has vertex equations and a basic waveform. A low stored alpha is not evidence of useful visibility; whether the net effect is perceptibly EEG-driven is unmeasured.

## 17. Comparison with the other visualizer types

```mermaid
flowchart TD
    Raw["EEG time-series frames"] --> Inspect["Raw Stream: inspect frame data/status"]
    Raw --> Wave["Calibrated Waveform: per-channel µV scaling and trace geometry"]
    Raw --> Welch["Backend scientific PSD: detrend, Hann taper and frequency-scaled power"]
    Welch --> PSD["Live PSD and five EEG bands"]
    Welch --> Spec["Spectrogram: frequency bins over time; power/color scaling"]
    A["Selected A and B sources"] --> Delta["Alignment/reference policy; waveform residual and spectral power delta"]
    Delta --> Dual["Dual comparison traces and residual/delta display"]
    Raw --> Butter["Butterchurn byte/audio-feature route described above"]
```

These are different plugin pipelines, unlike switching two Butterchurn presets. Sources: [scientific plugin family](../../../frontend/src/visualization/plugins/scientific/), [Welch transform](../../../backend/visualization/transforms/welch_psd.py), [delta transform](../../../backend/visualization/transforms/delta.py), and [raw stream](../../../frontend/src/visualization/plugins/raw-stream/index.ts). The current Welch call uses one full analysis segment per output, without averaging successive windows. Welch/spectrogram use explicit sample-rate and power/frequency contracts; Butterchurn's stock buckets do not inherit that EEG-band interpretation. Scientific controls such as window/hop, power scaling and baseline policy are independent of Butterchurn preset choice. Physical calibration remains unverified even when a display preserves the application's declared units.

## Shared and variable behavior

| Layer | Shared across Butterchurn presets? | What can vary? |
| --- | --- | --- |
| Source/projection | Same resolver and contracts | User-chosen source, channel, left/right binding |
| Ring, detrend, byte conversion | Same algorithm | V_ref, detrend setting, buffer history |
| Signed arrays, downsampling, FFT equalization | Same engine algorithm | Incoming data and history |
| Mono audio buckets and longAvg | Same calculation | Features change with input/FPS/history; not all visible elements use them |
| Basic waveform | Same drawing implementation | Mode, scale, smoothing, opacity, color; equations can override |
| Custom waves | Same optional implementation | Enabled slots, time versus FFT, smoothing, sample/point equations |
| Shapes and vertex/frame equations | Same execution engine | Completely different programs, state and feature use |
| Warp/composite and image feedback | Same rendering framework | Custom/default shaders, blur use, decay and texture behavior |
| Clock/randomness | Same supported application contract | Different preset dependencies; unseeded run state |
| Inactivity | Same host/renderer guards | Source state; preset cannot establish fresh input |

The complete [preset catalog audit](PRESET-CATALOG.md) lists all 100 entries and their static branches. [PRESET-CATALOG.json](PRESET-CATALOG.json) records the same non-personal metadata and catalog-entry fingerprints.

## Open questions and next work

- `#TODO DOE104-APP`: Design a clearer mapping explanation that separates shared engine processing from the selected preset's waveform/spectrum, feature, time and noise dependencies. Current text is not preset-aware. No UI behavior was changed in this work.
- `#TODO DOE104-AUDIT`: Static flags are declarations. Frame equations may enable/disable slots or overwrite values, and imported helpers may hide dependencies. Verify representative effective paths before promising exact per-preset explanations.
- `#TODO DOE102-INFLUENCE`: Measure input influence while controlling time, initial state, transition blending and image history; compare constant/changed input. Static token hits do not solve this.
- `#TODO DOE102-REPEATABILITY`: Research restart equivalence, seed feasibility, scheduling/FPS tolerance and random/noise state. Keep the earlier twelve per-plugin APP/TEST TODOs open in DOE-102.
- `#TODO DOE103-HARDWARE`: Run authorized live physical-headband checks. Synthetic and saved recordings do not certify physical signal correctness or disconnection behavior.

## Source anchors and audit method

First-party source links above resolve relative to this packet. Installed vendor artifacts are ignored dependencies, not newly copied source:

| Installed artifact | Symbols/lines inspected |
| --- | --- |
| `node_modules/butterchurn/lib/butterchurn.js` | AudioLevels 185–277; AudioProcessor 349–431; FFT 470–620; Renderer.calcTimeAndFPS 2531–2574; Renderer.render 2716 onward; BasicWaveform.processWaveform 5954; CustomWaveform.generateWaveform 6058 onward; Visualizer defaults/loadPreset 6500–6685 |
| `node_modules/butterchurn-presets/lib/butterchurnPresets.min.js` | `getPresets()` returns the actual 100-entry default catalog used by runtime.ts |
| `node_modules/butterchurn/package.json` | Installed version and upstream package identity |
| `node_modules/butterchurn-presets/package.json` | Installed catalog version and optional pack names |

Origin: [Butterchurn engine revision](https://github.com/jberg/butterchurn/tree/d90f271be02969d8f16a3ed6b6960c971da6eff9), [preset package source](https://github.com/jberg/butterchurn-presets). Evidence is the installed locked artifacts, not an assumption about the upstream repository's current head. No dependency API changes were implemented.

Audit method: load `getPresets()` in Node without creating a visualizer; inspect preset records and equation/shader strings; count explicitly base-enabled custom-wave/shape slots; distinguish declared spectrum flags; scan explicit feature/time/random tokens; hash serialized records. Engine defaults are wave_mode=0, wave_a=0.8, wave_smoothing=0.75, custom-wave spectrum=0 and enabled=0. The inventory applies these defaults where a base value is omitted. These are static declarations, not executed equations, reachable-code analysis or observed pixels. All discovered metadata comes from public installed code; no EEG was read.
