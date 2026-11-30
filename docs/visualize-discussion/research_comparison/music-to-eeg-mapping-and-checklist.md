# Music-to-EEG Visualizer Capability Mapping & Implementation Checklist

> **Purpose:** Map every audio/music input capability used by Winamp-style and creative visualizers to what the **Muse S Athena** provides (raw or mathematically derived), explicitly separating the **Mapping Layer** (mechanical, information-preserving adaptation) from the **Interpretation / Policy Layer** (opinionated, non-reversible, or deferred behaviors), followed by an actionable engineering checklist.

---

## 1. Architectural Boundary: Mapping Layer vs. Interpretation Layer

From the `Branch · Branch` discussion, MuseBoard should enforce a strict separation between two layers:

| Layer | Responsibility | Policy for Initial Implementation |
| :--- | :--- | :--- |
| **Mapping Layer** *(Compatibility Adapter)* | Mechanical translation between Muse signal units/rates/channels and a visualizer's expected numeric inputs (fixed amplitude multiplier, unit conversion, sampling-rate/bin remapping, explicit channel routing, sample buffering). | **INCLUDE** — prioritize reversible, information-preserving adaptations with explicit documented constants. |
| **Interpretation / Policy Layer** *(Opinionated / Deferred)* | Operations that alter relative signal magnitudes dynamically, invent rhythmic/perceptual triggers, or assign psychological meanings (dynamic normalization / AGC, automatic gain control, beat-detection heuristics, smoothing/filtering beyond engine defaults, "calmness" inference). | **DEFER by default** — keep disabled or bypassed initially; only introduce later as explicit, opt-in, documented experimental branches. |

---

## 2. Master Table A — Visualizer Music Capabilities Mapped to Muse

Every capability that audio visualizers consume from music, which engines use it, its Muse EEG/sensor equivalent, and where it belongs:

| # | Music / Audio Visualizer Capability | Visualizers Using It | Muse Raw or Derived Equivalent | Target Layer | Exact Adaptation / Formula | Initial Policy |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Raw PCM Waveform** (`[-1.0, 1.0]` time series) | projectM, Butterchurn (`timeByteArray`), Winamp `vis.h` (`waveformData`), AVS (`getosc`), TouchDesigner, Processing/p5.js, VisPy | Raw 256 Hz EEG channels (`TP9`, `AF7`, `AF8`, `TP10`) in µV | **Mapping Layer** | Fixed linear scale: `y = clamp(µV / V_ref, -1, 1)` (e.g., `V_ref = 100 µV` or `200 µV`), plus explicit DC offset removal if needed (`detrend="constant"`). Track clip count! | **Include** (fixed gain, never silent AGC) |
| 2 | **Stereo L / R Channels** (`2` channels) | projectM (`PROJECTM_STEREO`), Butterchurn (`timeByteArrayL/R`), Winamp `vis.h` (`[2][576]`), Processing (`.left`/`.right`) | 4 EEG electrodes (`TP9`, `AF7`, `AF8`, `TP10`) | **Mapping Layer** | Explicit user-selectable channel router (e.g., **Frontal pair:** `L=AF7, R=AF8`; **Temporal pair:** `L=TP9, R=TP10`; **Hemisphere mean:** `L=(TP9+AF7)/2, R=(AF8+TP10)/2`; or **Condition pair:** `L=Baseline, R=Experiment`). | **Include** (explicit selection, avoid unrecorded averaging) |
| 3 | **Multi-channel Array ($N > 2$)** | TouchDesigner (CHOPs), VisPy, WebGL scientific, p5.js custom | All 4 primary EEG (`+ 4 AUX`, `+ 16 OPTICS`, `+ 6 IMU` when wired) | **Mapping Layer** | Pass full `channels: Record<string, Float32Array>` directly in `SignalFrame` without collapsing to stereo. | **Include** in `SignalFrame` contract |
| 4 | **Sampling Rate Metadata** (44.1 / 48 kHz audio vs. 256 Hz EEG) | Winamp `sRate`, projectM, Butterchurn (`AudioContext.sampleRate`), TouchDesigner, Processing/p5.js | Muse EEG **256 Hz** (Optics **64 Hz**, IMU **52 Hz**) | **Mapping Layer** | **Prefer engine frequency adaptation** (pass true `sampleRateHz = 256` and pre-computed EEG FFT bins directly) rather than naive 44.1 kHz Web Audio upsampling. | **Include** (preserve true EEG Hz wherever engine allows) |
| 5 | **Full FFT Frequency Spectrum** (linear or log bins) | projectM (`spec`), Butterchurn (`freqByteArray`), Winamp `vis.h` (`spectrumData[2][576]`), AVS (`getspec`), TouchDesigner (`Audio Spectrum`), Processing/p5.js (`fft.analyze()`) | Backend Welch / Hann-windowed FFT of 256 Hz EEG across **0.5–100 Hz** (reusing `backend/analysis/spectral.py` math!) | **Mapping Layer** | Compute sliding 256–512 sample Hann FFT at 256 Hz (0.5–1.0 Hz bin resolution) and map `[0.5..100 Hz]` linearly or log-mapped across visualizer's `N` spectrum bins with a **fixed reference scale**. | **Include** (backend computes once, fan out to all instances) |
| 6 | **3-Band Energy (`bass`, `mid`, `treb`)** | projectM, Butterchurn, TouchDesigner (`low`/`mid`/`high`), p5.js (`getEnergy`) | **Explicit EEG band mapping:** e.g., `bass` ← Delta + Theta (`0.5–8 Hz`), `mid` ← Alpha + Low-Beta (`8–20 Hz`), `treb` ← High-Beta + Gamma (`20–100 Hz`) *(configurable!)* | **Mapping Layer** *(band selection)* + **Policy Caution** *(if engine applies `long_avg` AGC!)* | Compute band power integrals over explicit Hz intervals with fixed reference divisor (`band_power / P_ref`). **Bypass engine's internal `long_avg` division initially!** | **Include** fixed-reference mapping; **Defer** dynamic `long_avg` normalization |
| 7 | **5-Band Energy** (`bass`, `lowMid`, `mid`, `highMid`, `treble`) | p5.js `p5.FFT.getEnergy()`, TouchDesigner custom EQ | **Direct 1:1 EEG canonical 5-band match:** Delta (`0.5–4 Hz`), Theta (`4–8 Hz`), Alpha (`8–13 Hz`), Beta (`13–30 Hz`), Gamma (`30–100 Hz`) | **Mapping Layer** | Direct integral of Welch PSD over each canonical Hz band with documented fixed reference scale. | **Include** (natural 5-to-5 correspondence!) |
| 8 | **Attenuated / Smoothed Bands (`bass_att`, `mid_att`, `treb_att`)** | projectM, Butterchurn | Exponentially smoothed EEG band power | **Interpretation / Policy Layer** | Fixed-window moving average or explicit IIR decay constant (only if required by `.milk` presets that reference `*_att`). Must log exact decay time constant (`τ`)! | **Defer** custom smoothing; inherit or pass fixed-scale equivalent only when preset requires `*_att` |
| 9 | **Overall Amplitude / RMS / Envelope (`vol`, `level`)** | projectM (`vol`), p5.js (`p5.Amplitude`), Processing (`mix.level()`), TouchDesigner (`Analyze CHOP` RMS, `Envelope CHOP`) | Sliding-window EEG RMS voltage (µV) or Hilbert amplitude envelope | **Mapping Layer** | Deterministic RMS over fixed window (e.g., 128–256 samples) scaled by fixed `V_ref`. | **Include** (fixed scale, `normalize=false`) |
| 10 | **Dynamic Normalization / Automatic Gain Control (AGC)** | projectM (`BeatDetect` `long_avg`), Butterchurn (`AudioLevels` `longAvg` + `AnalyserNode` dB clamp), TouchDesigner `audioAnalysis.tox` | *(No raw Muse equivalent — alters raw amplitude!)* | **Interpretation / Policy Layer** | Divides signal by sliding historical energy, concealing 4× amplitude differences (10 µV vs. 40 µV). | **DEFER / EXCLUDE initially** (opt-in toggle only later in Exploratory Mode) |
| 11 | **Beat / Kick / Snare Onset Detection** (`b`, `beatSensitivity`, `isKick`, `PeakDetect`) | projectM, Butterchurn, Winamp AVS (`b`), TouchDesigner (`kickDetection`), Processing (`BeatDetect`), p5.js (`PeakDetect`) | **Option 1 (Initial):** Disabled (`0` / `false`). **Option 2 (Later):** Explicit observable EEG event detector (burst onset, threshold persistence, or **PPG cardiac R-peak / pulse beat** at 64 Hz!) | **Interpretation / Policy Layer** | Audio beat detectors assume 60–180 BPM percussive drums. For EEG, replace later with explicit, reproducible **Event Detection Plugins** (or wire heart pulse from Muse Optics/PPG if desired!). | **DEFER** initially (`b = 0`); build as separate Event Detection Plugin later |
| 12 | **Spectral Centroid ("Brightness")** | TouchDesigner (`spectralCentroid`), p5.js (`fft.getCentroid()`) | EEG Spectral Edge / Spectral Centroid (center-of-mass frequency in Hz across `0.5–100 Hz`) | **Mapping Layer** | $\text{Centroid} = \frac{\sum f_k P(f_k)}{\sum P(f_k)}$ in true EEG Hz (shifts higher during Beta/Gamma, lower during Delta/Theta). | **Include** (pure mathematical descriptor, no interpretation) |
| 13 | **Spectral Complexity / Flatness / Entropy** | TouchDesigner / custom GLSL / p5.js | EEG Spectral Entropy (Shannon entropy of normalized PSD) | **Mapping Layer** | $H = -\sum \hat{P}_k \log \hat{P}_k$ over `0.5–100 Hz`. Pure measurable property (e.g., drives particle dispersion). | **Include** (pure mathematical descriptor) |
| 14 | **Phase & Instantaneous Phase / Harmonics** | TouchDesigner, VisPy, p5.js custom, AVS SuperScope | Hilbert instantaneous phase (`TP9`, `AF7`, `AF8`, `TP10`), cross-channel phase difference, phase-space (`x(t)` vs `x(t+τ)`) | **Mapping Layer** | Exact Hilbert transform or time-delay embedding in backend transformation plugin. | **Include** (great for Radial / Phase Space visualizers) |
| 15 | **Inter-channel Correlation / Coherence** | Stereo phase scope / Lissajous (Winamp, TouchDesigner, p5.js, VisPy) | Pairwise electrode correlation & frequency-band coherence (`TP9↔AF7↔AF8↔TP10`) | **Mapping Layer** | Sliding-window correlation / coherence matrix across the 4 electrodes (drives stereo width, Lissajous shapes, or connecting-line brightness). | **Include** (especially rich on 4-channel EEG!) |
| 16 | **Transient / Sudden Energy Change (Spectral Flux)** | TouchDesigner (`Slope CHOP`), Minim `BeatDetect`, custom shaders | First derivative of EEG amplitude or positive spectral flux (also correlates with blink/EMG spikes!) | **Mapping Layer** *(math)* + **Artifact Guard** | Pair with IMU (`ACC`/`GYRO`) or amplitude-spike flags so blinks/jaw clenches are visibly distinguishable from quiet transients. | **Defer** automatic trigger; expose raw flux later |
| 17 | **Frame Clock, Playback Timing & PRNG Seed** (`time`, `frame`, `randomSeed`) | All engines | Muse sample-relative timestamp (`timestamp_us`) + saved replay seed | **Mapping Layer** | Drive replay visualizations from **recording sample clock** + persisted PRNG seed so replaying the same saved file yields identical frames. | **Include** (core deterministic replay requirement) |

---

## 3. Master Table B — Reverse View: Everything Muse Provides → How Visualizers Can Use It

Starting from the Muse headband outward, where does every available Muse data stream go?

| Muse Source Stream | Available Today in MuseBoard? | Best Visualizer Usage (Mapping Layer) | Artifact / Operational Usage (Not Direct Visual Music Driver) |
| :--- | :---: | :--- | :--- |
| **Raw EEG (`TP9`, `AF7`, `AF8`, `TP10` @ 256 Hz)** | **Yes** | Primary waveform, stereo/quad routing, FFT/Welch spectrum, 5-band power, spectral centroid/entropy, phase space, inter-channel coherence, baseline residual delta | Flat-line / clipping detection, saturation flags |
| **Aux EEG (`AUX_1`–`AUX_4` @ 256 Hz)** | Decodable via OpenMuse (not yet wired) | Additional channels for 8-channel scientific or spatial plugins | Reference / auxiliary sensor inspection |
| **Optics / PPG / fNIRS (`16 ch` @ 64 Hz)** | Decodable via OpenMuse (not yet wired) | **Natural biological rhythm driver!** Pulse waveform / heart-beat onset (real biological "beat" trigger!), HRV envelope, slow hemodynamic color/background drift | Ambient light (`*_AMB`) contamination check |
| **Accelerometer (`ACC_X/Y/Z` @ 52 Hz)** | Decodable via OpenMuse (not yet wired) | Optional motion/tilt visual axis or 3D camera parallax | **Primary physical-movement artifact tagger** (flag EEG segments contaminated by head movement) |
| **Gyroscope (`GYRO_X/Y/Z` @ 52 Hz)** | Decodable via OpenMuse (not yet wired) | Optional rotational shader/camera input | Head-turn artifact tagger |
| **Battery (`0.2–1.0 Hz`)** | Decodable via OpenMuse (not yet wired) | *None* | Dashboard status indicator / operational telemetry |
| **Contact Quality (`HSI_PRECISION` / future `N14`)** | Pending validation (`N14`) | Optional visual opacity/desaturation warning when contact is poor | **Gate / confidence overlay** (never hide unknown contact quality) |
| **SDK Blink / Jaw Clench (`ARTIFACTS`)** | LibMuse mode only | Optional explicit event marker overlay | **Artifact tagging** (prevent mistaking blink/EMG spikes for neural events) |
| **User Activity Markers & Ranges (SQLite)** | **Yes** | Synchronized visual timeline markers; baseline vs. experiment split selector for dual-instance visualizers | Experiment tagging, reproducible replay bookmarks |
| **Backend Derived Deltas (Baseline vs. Experiment)** | Partial (`spectral.py` offline) | **Feed residuals & spectral deltas directly into the SAME visualizer engines** (source-agnostic architecture!) | Hypothesis generation & scientific validation |

---

## 4. Compatibility Layer & Proof-of-Concept Checklist

Actionable checklist aligned with MuseBoard's existing architecture (`backend/` FastAPI + Python/uv + SQLite; `frontend/` React + TypeScript + Vite) and the `Branch · Branch` minimum-necessary-adaptation policy:

### Phase 0 — Engine Input Audit *(Before Writing UI Code)*
- [ ] **Audit Butterchurn's `AudioProcessor` & `AudioLevels` source:** Confirm exact minimal shim needed to inject MuseBoard's `Float32Array` waveform + 256 Hz FFT spectrum and override `longAvg` dynamic normalization with a fixed reference scale.
- [ ] **Verify WebGL context budget on target Mac (`macOS 12.7.6, Intel x86_64`):** Confirm 4 simultaneous `<canvas>` instances (e.g., 2 Butterchurn + 2 Scientific WebGL) render smoothly without dropping MuseBoard's BLE acquisition frames.
- [ ] **Decide initial window manager library:** Evaluate **Dockview** (recommended in `Winamp Comp`) for resizable, dockable, multi-instance visualization panels inside `frontend/`.

### Phase 1 — Shared Signal Contract & Non-Destructive Stream (`Mapping Layer` Foundation)
- [ ] **Define shared `SignalFrame` contract** (Python Pydantic + TypeScript interface): `timestamp_us`, `timestamp_source`, `sample_rate_hz` (`256`), `units` (`"uV"`), `channels` (`["TP9", "AF7", "AF8", "TP10"]`), raw `samples`, optional `spectrum` (true Hz axis + µV²/Hz), optional `bands` (Delta/Theta/Alpha/Beta/Gamma), and `source_id` (`"live-eeg"`, `"recording:<id>"`, `"baseline"`, `"delta"`).
- [ ] **Preserve raw data untouched:** Ensure visualization consumers read from an in-process pub/sub event bus (`backend/streaming/event_bus.py`) and can **never** mutate stored SQLite/recording samples or interrupt `backend/acquisition/` BLE collection.
- [ ] **Deterministic replay source:** Implement a replay stream provider that plays any saved MuseBoard recording through the exact same `SignalFrame` WebSocket stream as live EEG, driven by sample index rather than jittery wall clock.

### Phase 2 — Compatibility Adapter Policy (`Include` vs. `Defer`)
- [ ] **Include — Fixed amplitude scaling:** Configurable fixed `V_ref` (e.g., `100 µV` → `1.0`) with explicit clipping counter/indicator (no silent saturation).
- [ ] **Include — Numerical unit conversion:** Documented conversion from raw µV and µV²/Hz into visualizer normalized ranges (`[-1, 1]` / `[0, 1]` / `[0..255]`).
- [ ] **Include — Explicit channel routing:** User-visible channel selector (`AF7/AF8`, `TP9/TP10`, hemisphere pairs, single channel, or residual delta) recorded in workspace config.
- [ ] **Include — True EEG frequency-bin mapping:** Compute 256 Hz Hann-windowed FFT/Welch spectrum in backend (reusing `backend/analysis/spectral.py` patterns) and map `0.5–100 Hz` cleanly into visualizer spectrum bins & 3-band / 5-band drivers.
- [ ] **Defer — Dynamic normalization & AGC:** Explicitly disabled/bypassed by default so a 4× EEG amplitude difference (`10 µV` vs. `40 µV`) remains visually 4×.
- [ ] **Defer — Automatic beat detection, artificial frequency emphasis, and extra smoothing:** Set beat triggers to `false` initially; document any smoothing inherited from a preset's own equations.
- [ ] **Defer — Automatic artifact removal (tag instead):** Do not silently strip blinks/motion; plan to wire `OpenMuse` `ACCGYRO` (52 Hz) and saturation flags as visible artifact overlays rather than deleting samples.

### Phase 3 — Dual-Engine Validation (`Exploratory Mode` + `Scientific Mode`)
- [ ] **Plugin 1 — Butterchurn (`Exploratory Mode`):** Implement `ButterchurnPlugin` conforming to `VisualizationPlugin` (`initialize`, `update`, `resize`, `dispose`) with preset cycling (`butterchurn-presets`), fixed-scale `AudioLevels` adapter, and optional explicit toggle for stock dynamic normalization.
- [ ] **Plugin 2 — Scientific WebGL (`Scientific Mode`):** Implement a calibrated multichannel waveform + scrolling spectrogram plugin (`webgl-plot` + WebGL2 texture shader) using the **same** `VisualizationPlugin` contract — proving the plugin host is not coupled to Butterchurn.
- [ ] **Plugin 3 (Optional) — Transparent Creative Sketches (`p5.js`):** Implement 2–4 zero-AGC mathematical visualizers (Phase space, Radial spectral persistence, Inter-electrode coherence lines, Spectral entropy particles).

### Phase 4 — Multi-Instance & Reproducibility Closeout
- [ ] **Simultaneous instances:** Run at least 3–4 independent instances at once (e.g., `Live EEG → Butterchurn`, `Live EEG → Scientific Spectrogram`, `Baseline → Waveform`, `Delta → Butterchurn`).
- [ ] **Reproducibility manifest:** Persist recording ID, transformation versions, fixed scaling factor `V_ref`, channel map, engine ID, preset ID, and PRNG seed so any interesting visual pattern can be replayed bit-for-bit and traced straight back to raw µV and true Hz.
- [ ] **Expand Muse sensors (Optional follow-up):** Wire `OpenMuse.decode`'s already-available `ACCGYRO` (52 Hz, for movement artifact tagging) and `OPTICS` (64 Hz, for PPG heart-rate / fNIRS slow dynamics) into `SignalFrame` as separate typed streams.
