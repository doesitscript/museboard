# Pipeline terms, ten preset examples and reproducibility

**Binding requirement VC-01:** All visualization transformations must be data/event-driven, traceable and repeatable. See [VISUALIZATION-CONTRACT.md](VISUALIZATION-CONTRACT.md). Descriptions of existing randomness/time effects below document limitations, not acceptable final behavior. Research and implementation compliance remain open.

## Hann/Welch in plain language

A pipeline is the ordered set of operations between input samples and the displayed result. MuseBoard's scientific spectrum pipeline answers **how much signal power is present at each frequency**, rather than drawing MilkDrop-style effects.

```mermaid
flowchart LR
    EEG["Selected EEG samples in µV"] --> Window["Keep one recent window of N samples"]
    Window --> DC["Optionally subtract its mean"]
    DC --> Hann["Multiply by a Hann taper"]
    Hann --> FFT["Fourier transform: separate frequency components"]
    FFT --> Power["Squared magnitudes with density normalization"]
    Power --> PSD["Spectrum: frequency Hz versus µV²/Hz"]
    PSD --> Bands["Integrate frequency ranges into EEG band power"]
    PSD --> Display["Spectrum curve or a new spectrogram time column"]
```

- **Window:** a selected length of recent samples. At 256 samples/s, 256 samples cover one second, 512 cover two seconds, and 1024 cover four seconds. Longer windows offer finer frequency-bin spacing, but represent a longer span of changing activity. They do not identify instantaneous frequencies with arbitrary precision.
- **Hann:** a smooth taper multiplied into each window so the beginning/end contribute less than the middle. Abruptly cutting a signal at arbitrary endpoints spreads energy into nearby frequencies (spectral leakage); tapering reduces that spreading, with a tradeoff in peak width. It does not remove all noise or artifacts.
- **FFT:** the calculation that converts the window into frequency components.
- **Power spectral density (PSD):** frequency-dependent power normalized per Hz. The code declares µV²/Hz from its input µV contract; this does not establish physical sensor calibration.
- **Welch:** generally, estimate PSD in shorter, potentially overlapping segments and average their power estimates. See [SciPy's official Welch documentation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.welch.html).

**Important implementation distinction:** our processor keeps exactly `window_samples` samples and calls SciPy with `nperseg=window_samples`. Therefore each call contains **one segment**, producing one Hann-windowed power estimate. Successive outputs use overlapping sliding windows; they are **not averaged together by this transform**. Calling it Welch names the function/path, but saying it performs multi-segment averaging in each current output would be incorrect. Window/hop controls describe the sliding analysis; hop is not SciPy's internal segment-overlap setting. The processor can coalesce eligible updates within an incoming batch, emitting the final window once per processed frame.

The science pipeline also computes delta 0.5–4 Hz, theta 4–8 Hz, alpha 8–13 Hz, beta 13–30 Hz and gamma 30–100 Hz integrals, subject to available bins and configured frequency limits. These are descriptive frequency bands, not inferred mental states.

Butterchurn takes another route: selected EEG samples → rolling history → detrend/fixed scale → 8-bit waveform arrays → stock FFT magnitude/equalization and audio-style normalized buckets → preset visual program. It does not apply the scientific Hann/power-density calculation and does not receive its five-band summary. That is what the report's quoted sentence means.

## Scientific controls are not Butterchurn presets

“Window/hop, power scaling and baseline policy” refers to settings in the scientific visualizers. These are separate from names such as Royal Mashup in the Butterchurn dropdown. The scientific controls do not currently configure Butterchurn.

| Setting/example | Where it applies | What it changes |
| --- | --- | --- |
| Window 256, hop 32 | PSD or Spectrogram | At nominal 256 Hz: one-second analysis window; update eligibility after 0.125 seconds of additional samples. |
| Window 1024, hop 32 | PSD or Spectrogram | Four-second history, 0.25-Hz FFT-bin spacing instead of 1 Hz for 256 samples; longer temporal span. |
| Hop 16 versus 64 | PSD or Spectrogram | At 256 Hz, eligibility every 0.0625 versus 0.25 seconds; no improvement in a fixed window's frequency resolution. Actual emission also depends on batch delivery. |
| Constant detrend versus none | PSD or Spectrogram | Remove the window's mean before estimating power, or keep the offset. |
| Linear power scaling | Spectrogram | Map power directly to color using a chosen maximum; large peaks can dominate the displayed contrast. |
| dB power scaling | Spectrogram | Use a logarithmic ratio to a reference, with floor and display limits; makes a wide range of powers easier to compare. It changes colors, not the recorded EEG. |
| Absolute versus relative bands | PSD & 5-Band | Show integrated band power versus a fraction of the summed canonical band powers. Relative values can hide an overall amplitude increase. |
| Paired Window | Dual Input | Compare the chosen A and B windows; the reference can change as A advances. |
| Fixed Range Mean | Dual Input | Build a reference spectrum from a selected A range; compare changing B against that cached reference. A's natural end need not invalidate the cached reference. |
| Live Window vs Replay Window | Dual Input | Compare live and replay inputs under the existing alignment/synchronization contracts. This does not imply clinical or causal comparability. |

Theoretical frequency-bin spacings above are `sampleRate / windowLength`; Hann tapering also broadens peaks. These are not physical timing acceptance claims.

## Ten real Butterchurn preset examples

These ten names exist in the actual default catalog. The descriptions identify code dependencies and declared branches, not measured visible responsiveness. None has a currently supported seed/reproducible-replay guarantee in MuseBoard.

| Preset | What its code does differently |
| --- | --- |
| **$$$ Royal - Mashup (197)** | Three base-enabled custom waves use time-waveform input. Point equations combine waveform values with bass features and time; frame state also influences zoom. Custom warp and composite shader text. |
| **$$$ Royal - Mashup (220)** | Three custom waves select FFT spectrum input. Vertex zoom depends on bass/treb; a wave program uses mid_att and time. Some waveform-derived assignments are overwritten, so a token reference alone is not proof of visible influence. Custom warp includes noise/random-frame input. |
| **$$$ Royal - Mashup (431)** | No base-enabled custom waves. Basic waveform mode 7 is configured with low stored alpha; frame equations include time and bass-related state. Shaders reference random values. A low alpha is not a sensitivity measurement. |
| **_Aderrasi - Wanderer in Curved Space … (Geiss color mix)** | Basic waveform mode 5; vertex equations combine bass-related threshold state, time and coordinates to alter displacement/zoom. Frame colors also vary with time. |
| **_Geiss - Artifact 01** | Basic waveform mode 7. Explicit equations animate color, position and rotation using time/frame; no explicit band tokens were found in the static scan. The basic waveform remains a possible EEG route; absence of band tokens does not mean no EEG influence. |
| **_Geiss - Desert Rose 2** | Basic waveform mode 2, scale 2.827 and smoothing 0.09. Time drives color/motion, with bass_att-related threshold/residual state; custom-wave slots are base-disabled. |
| **_Geiss - untitled** | One base-enabled custom shape, no base-enabled custom waves, and a low-alpha basic waveform. Includes band-related state and time; shader text references random-frame input. |
| **_Mig_049** | Three base-enabled custom shapes, no base-enabled custom waves. Frame equations include time-driven motion and bass_att threshold state. The declared basic waveform has zero smoothing; stock input smoothing is a different layer. |
| **_Mig_085** | Two base-enabled waveform custom waves. A movement accumulator depends on bass and bass_att; its state is passed onward through q1. Different history produces different internal state even with identical current samples. |
| **_Rovastar + Geiss - Hurricane Nightmare (Posterize Mix)** | Basic waveform mode 1. Accumulated q8 state uses bass/bass_att threshold logic and affects zoom/rotation; colors also vary with time. Default warp path with custom composite text. |

Base settings can be overridden by equations. “Random token absent” does not prove deterministic output because engine-created noise, initial state, image feedback, elapsed-time scheduling and rendering still exist. See the [full inventory](PRESET-CATALOG.md) and [pipeline report](MAPPINGS.md).

## What reproducibility means for Butterchurn

Your understanding is correct about the **current application contract**: we cannot promise identical visualizations from the same recording. MuseBoard exposes no seed control (`supportsSeed: false`); stock engine initialization creates random values/noise, the engine clock is influenced by estimated FPS, and output depends on accumulated state and previous images.

That is different from proving every preset is fundamentally incapable of deterministic behavior. A preset may ignore particular random inputs; a modified, controlled engine might make its effective inputs repeatable. We have not established this for any of these ten presets.

| Desired result | Current conclusion |
| --- | --- |
| Recalculate the same scientific PSD from the exact same window/settings | Designed to be deterministic numerically within a fixed environment; cross-version/machine comparisons should use a defined tolerance. This does not promise identical dashboard pixels or sample windows under different delivery schedules. |
| Replay the same EEG into the same Butterchurn preset | Supported as playback; does not guarantee the same image sequence. |
| Preserve exactly what was shown | Save a rendered video/image sequence. That reproduces the saved output, not a new render or proof of signal influence. No recording/export feature is added here. |
| Generate equivalent patterns on a new Butterchurn run | Requires controlled experiments and a definition of acceptable similarity; not currently verified. |
| Generate identical new frames on the same rendering environment | Would require engineering and validation of every effective random/time/state input, delivery sequence and initial image. Not implemented or guaranteed. |
| Pixel-identical regeneration across different GPUs/browsers | A stronger target with additional rendering/precision constraints; no guarantee here. |

```mermaid
flowchart TD
    EEG["Same recording and exact sample-to-frame schedule"] --> Run["Controlled preset run"]
    Config["Same preset, channels, scale, detrend, transition settings"] --> Run
    State["Reset rings, averages, preset variables and feedback image"] --> Run
    Random["Control effective random calls and noise textures"] --> Run
    Clock["Fixed frame clock and FPS-dependent behavior"] --> Run
    GPU["Fixed canvas size, engine build and rendering environment"] --> Run
    Run --> Compare["Compare features or images with a stated tolerance"]
```

This is a research target, not the current implementation. **Adding one seed field would not by itself meet it.** DOE-102 retains the work to establish feasibility, identify effective randomness, select comparison tolerances and prove influence. No seed support, deterministic engine or new runtime work is claimed by this clarification.

## Source evidence

- [Scientific transform](../../../backend/visualization/transforms/welch_psd.py): bounded window buffer, call to SciPy, emit policy and band integration.
- [Spectrogram settings](../../../frontend/src/visualization/plugins/scientific/spectrogram-config.ts), [PSD settings](../../../frontend/src/visualization/plugins/scientific/psd-bands.ts), [Dual settings](../../../frontend/src/visualization/plugins/scientific/dual-delta-config.ts).
- Butterchurn source anchors and installed artifact identities are recorded in [MAPPINGS.md](MAPPINGS.md) and [SOURCE-AUDIT.json](SOURCE-AUDIT.json).
- Checked the installed preset equation strings for these ten examples. No runtime trials, private EEG, hardware, app changes or commits were performed for this clarification.

## Feasibility clarification — upstream is different from the installed engine

Read-only inspection on December 16, 2026 found upstream revision `fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e` provides `deterministic`/`testMode` and `seed` initialization in [visualizer.js](https://github.com/jberg/butterchurn/blob/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e/src/visualizer.js), with a [visual test harness](https://github.com/jberg/butterchurn/blob/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e/test/visual/test-wasm.html) supplying explicit audio arrays and frame deltas. This is positive evidence that controlled replay is supported as an upstream test use case; it does not prove all presets meet VC-01 or any image tolerance.

These initialization hooks are absent from our installed 2.6.7 bundle (`deterministicMode`, `initializeRNG`, `opts.seed` and `opts.deterministic` tokens absent). Earlier claims about absent seed support apply to that installed engine/application, not every Butterchurn revision. No package was changed or installed. Compatibility with our current preset catalog is unverified.

The upstream [RNG context](https://github.com/jberg/butterchurn/blob/fbac2f6bab62fd9c6a50ebbeb29359c5eb05903e/src/utils/rngContext.js) uses shared global state and overrides `Math.random`, `window.rand` and `window.randint` in deterministic/test mode. Multiple pane isolation, other application callers and lifecycle cleanup therefore need explicit investigation before adoption.

Butterchurn is not established as fundamentally incapable. The current integration is not verified compliant; upstream deterministic replay is one feasibility lead. VC-01 additionally requires data/event causality and inspectable transformation lineage. Seeded decoration alone still fails that requirement. A bounded proof with one audited preset must test input influence, restart/state replay, source cutoff, pane isolation and defined image/state tolerances before expanding support. A compatible pinned upgrade, adaptation or replacement remains a design/research choice in DOE-102, not an implemented solution or authorization to change dependencies.
