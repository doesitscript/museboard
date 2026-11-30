# Captured Muse Data → Visualization Layer Mapping Scorecard

> **Purpose:** Evaluate exactly how well the data **MuseBoard already captures on disk today** (`backend/capture/` + `backend/acquisition/openmuse_packets.py`) maps to every input capability the visualization layer needs — clearly distinguishing what works **immediately from existing captures**, what is **computable deterministically in the Mapping Layer**, what is **toggleable in the Interpretation Layer**, and where **hardware/capture gaps** remain.

---

## 1. What MuseBoard Actually Captures Today (Verified from Code)

Inspected directly in [`backend/capture/models.py`](../../../backend/capture/models.py), [`backend/capture/writer.py`](../../../backend/capture/writer.py), [`backend/capture/samples.py`](../../../backend/capture/samples.py), and [`backend/acquisition/openmuse_packets.py`](../../../backend/acquisition/openmuse_packets.py):

| Captured Artifact | Exact Stored Fields | Rate / Structure | Immediate Visualization Readiness |
| :--- | :--- | :--- | :--- |
| **NDJSON sample file** (`SampleRow`) | `elapsed_seconds` (monotonic), `event.sequence`, `event.timestamp_us`, `event.timestamp_source` (`"sample-relative"` \| `"sdk-source"`), `event.channels` (`["TP9", "AF7", "AF8", "TP10"]`), `event.values` (4 finite floats in **µV**) | **256 Hz**, append-only NDJSON, **sparse byte-offset index every 256 samples (~1 s)** | **Ready immediately** for live streaming, O(1) seek, labeled-range looping, and deterministic replay! |
| **SQLite `Capture` metadata** | `id`, `run_id`, `mode`, `sdk_version`, `transport`, `transport_version`, `source_hash`, `started_at`, `ended_at`, `status`, `elapsed_seconds`, `sample_count` | 1 row per capture | **Ready immediately** for selecting previous runs in any visualization pane. |
| **SQLite `Marker` & revision history** | `kind` (`point` \| `range_start` \| `range_end`), `label`, `tags`, `at_seconds`, `original_at_seconds`, `clicked_at`, `range_id`, `signal_context`, `revision`, `history` | Event-driven | **Ready immediately** for timeline overlays, looping a labeled range, and storing blink sync anchors. |
| **Offline Welch PSD & alpha** (`backend/analysis/spectral.py`) | Hann-windowed Welch PSD (`scipy.signal.welch`), discontinuity breaks (`channel layout change`, `sample clock discontinuity`, `host arrival gap > 1.0s`) | Sliding windows | **Reusable DSP math** for streaming FFT & band power in `backend/visualization/`. |

---

## 2. Scorecard: How Well Captured Muse Data Maps to Visualization Layer Needs

**Readiness Legend:**
- **Direct (100% Ready Today):** Present directly in `SampleRow` / SQLite with only mechanical unit/channel mapping.
- **Computable Now (Ready in Mapping Layer):** Deterministically computed in Python (`numpy`/`scipy`) from existing 4-ch 256 Hz captured EEG — no new hardware capture required.
- **Toggleable Policy (Interpretation Layer):** Computable from captured EEG, **OFF by default**, user-toggleable per pane.
- **Partial / Future Capture Gap:** Hardware supports it (and pinned `OpenMuse.decode` defines it), but current NDJSON captures do not record it yet.

| # | Visualization Layer Need (Music Analogy) | Captured Muse Source | Readiness | Mapping Quality | How It Connects in MuseBoard | Gaps / Honest Caveats |
| :-: | :--- | :--- | :--- | :---: | :--- | :--- |
| 1 | **Raw Stream / No Visualization (`None`)** | `event.values[0..3]` (`TP9`, `AF7`, `AF8`, `TP10`) | **Direct** | **High** | Direct pass-through of µV samples + timestamps with zero creative transformation. | Nominal 256 Hz clock (`N13` pending); contact quality unknown (`N14`). |
| 2 | **Time-Domain Waveform** (`PCM [-1, 1]`) | Any single electrode (`TP9`/`AF7`/`AF8`/`TP10`) or mix | **Direct** | **High** | `y = clamp((uV - dc) / V_ref, -1, 1)` with user-adjustable `V_ref` & clipping indicator. | Single-channel cycling (`↻`) works across all 4 captured electrodes today. |
| 3 | **Stereo / Dual-Input (`Left`, `Right`)** | Any 2 electrodes (e.g., `AF7`/`AF8`, `TP9`/`TP10`), hemisphere means, or 2 separate runs (`Run A` / `Run B`) | **Direct** | **High** | Multi-input slot selectors (`Input A`, `Input B`) bind any 2 captured sensors or recordings independently. | Exact match for 2-channel visualizers; preserves full 4-ch array for quad/scientific plugins. |
| 4 | **Continuous Playback, Seeking & Looping** | Sparse 256-sample NDJSON index + `Capture`/`Marker` ranges | **Direct** | **High** | O(1) seek via sparse index; play/pause/loop full capture or a specific labeled marker range at `0.25×`–`2×`. | Arrival gaps (`> 1s`) remain explicit rather than silently interpolated. |
| 5 | **Full Frequency Spectrum (`FFT`)** | Sliding 256–512 sample Hann FFT on captured 256 Hz EEG | **Computable Now** | **High** | Computed once in backend (`0.5–100 Hz`, 0.5–1 Hz bin spacing) and mapped across visualizer bins without 44.1 kHz distortion. | 256 Hz Nyquist is 128 Hz (ideal for EEG; never feed through 44.1 kHz Web Audio FFT). |
| 6 | **Sub-Band Energies (`Bass / Mid / Treble` or 5-Band)** | Welch PSD integrals across Delta (`0.5–4`), Theta (`4–8`), Alpha (`8–13`), Beta (`13–30`), Gamma (`30–100 Hz`) | **Computable Now** | **High** | 5-band maps 1:1 to canonical EEG bands; 3-band maps `Low=Delta+Theta`, `Mid=Alpha+LowBeta`, `High=HighBeta+Gamma` ÷ fixed `P_ref`. | Band boundaries are explicit & inspectable via the pane info (`ⓘ`) popup. |
| 7 | **Amplitude Envelope / Overall Energy (`RMS`, `vol`)** | Windowed RMS or Hilbert envelope of captured EEG (µV) | **Computable Now** | **High** | Deterministic fixed-window RMS ÷ fixed `V_ref`. | Directly preserves 4× amplitude differences when dynamic normalization is OFF. |
| 8 | **Spectral Centroid & Spectral Entropy** ("brightness" / complexity) | Weighted mean Hz & Shannon entropy of normalized Welch PSD | **Computable Now** | **High** | Pure mathematical spectral descriptors computed over `0.5–100 Hz`. | Sensitive to broadband EMG/movement noise until `ACCGYRO` artifact tagging is added. |
| 9 | **Cross-Channel Coherence / Correlation / Phase** | Multi-input pairs across `TP9`, `AF7`, `AF8`, `TP10` | **Computable Now** | **High** | Sliding Pearson correlation, spectral coherence, Hilbert phase diff, and phase-space embedding (`x(t)` vs `x(t+τ)`). | Multi-input pane selector lets you swap any electrode pair on the fly. |
| 10 | **Baseline vs. Experiment Residual / Delta** | Any 2 captured runs (or Saved Baseline vs. Live EEG) | **Computable Now** | **High** | Backend computes spectral delta & aligned residual stream and feeds it as a first-class `source_id` into any visualizer. | Alignment uses confirmed sync anchors (e.g., blink pulse) rather than silent warping. |
| 11 | **Physiological Time-Sync Anchors (Blink Pulse)** | Captured frontal `AF7` + `AF8` correlated deflections + SQLite `Marker` | **Computable Now** | **High** | High-SNR frontal blink pulses (`AF7` & `AF8`) propose candidate sync timestamps for user confirmation → explicit run/video offset. | Dual start+end anchors also estimate nominal-clock drift (`N13`). |
| 12 | **Dynamic Normalization / AGC & Band Smoothing (`*_att`)** | Derived from captured EEG band power / RMS | **Toggleable Policy** | **Medium (Intentional)** | **OFF by default** (fixed reference scaling); user can toggle **ON** per pane (with visible badge + info popup) when exploring artistic presets that expect auto-leveled input. | Conceals absolute amplitude ratios when ON — clearly labeled whenever active. |
| 13 | **Beat / Onset / Transient Trigger (`b`, `PeakDetect`)** | Option A: EEG burst threshold (toggleable); Option B: Cardiac PPG pulse (future Optics capture) | **Toggleable Policy** (EEG) / **Capture Gap** (PPG) | **Low–Medium** | **OFF by default (`false`)**; opt-in observable EEG burst/threshold detector later, or real cardiac beat once 64 Hz `OPTICS` is wired. | EEG has no native 120 BPM drum track; audio beat heuristics are misleading unless opt-in. |
| 14 | **Physical Movement / Motion Artifact Tagging** | Muse `ACCGYRO` (6 ch @ 52 Hz) | **Capture Gap** *(decodable in OpenMuse)* | **Future High** | Pinned `OpenMuse.decode` already parses `ACC_X/Y/Z` & `GYRO_X/Y/Z`, but `openmuse_packets.py` does not emit or save them yet. | Until wired, blinks/head motion show up in EEG without an independent IMU channel. |
| 15 | **Heart Rate / Hemodynamics (PPG / fNIRS)** | Muse `OPTICS` (up to 16 ch @ 64 Hz) | **Capture Gap** *(decodable in OpenMuse)* | **Future High** | Pinned `OpenMuse.decode` already parses `OPTICS_*`, not yet wired into `openmuse_packets.py` or `writer.py`. | Great future slow-rhythm & real biological pulse driver. |
| 16 | **Electrode Contact Quality Gate (`HSI`)** | Pending `N14` validation (`docs/bluetooth/VALIDATION-TODO.md`) | **Capture Gap** *(unverified)* | **Pending** | Must remain visibly marked as `unknown` until physical lift/settle validation (`N14`) passes. | Never substitute flat-line/noise heuristics as verified contact quality. |

---

## 3. Bottom-Line Readiness Summary

- **11 of 16 visualization capabilities (100% of core EEG time, frequency, sub-band, envelope, spectral shape, cross-channel, A-vs-B delta, looping replay, raw pass-through, and blink-sync needs)** map cleanly and directly to the **4-channel 256 Hz EEG + SQLite markers that MuseBoard already captures today**.
- **2 capabilities (Dynamic Normalization/AGC and Beat/Onset Triggers)** are intentionally **default-OFF user toggles** so you never silently lose amplitude fidelity, while still letting you enable them interactively per pane when exploring reactive presets.
- **3 capabilities (`ACCGYRO` motion, `OPTICS` PPG/fNIRS, and verified `N14` contact quality)** are clean future extensions already anticipated by the typed `SignalFrame` contract and pinned `OpenMuse.decode`.
