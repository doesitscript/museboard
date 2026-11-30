# Muse Signal & Capability Inventory

> **Scope:** Everything available from the Muse headband ecosystem (specifically the user's **Muse S Athena / MS-03**, firmware `3.1.29`), separated clearly into what **MuseBoard already acquires today**, what **pinned `OpenMuse` can decode on Athena**, what **official LibMuse SDKs expose**, and what **derived mathematical features** can be computed in MuseBoard's Python backend.

---

## 1. Layer A — Currently Acquired & Computed in MuseBoard Today

Verified directly from [`backend/acquisition/openmuse_packets.py`](../../../backend/acquisition/openmuse_packets.py), [`backend/acquisition/openmuse_session.py`](../../../backend/acquisition/openmuse_session.py), and [`backend/analysis/spectral.py`](../../../backend/analysis/spectral.py):

| Signal / Capability | Exact MuseBoard Source | Channels / Structure | Rate / Resolution | Units / Scale | Current Status & Known Caveats |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary 4-channel raw EEG** | `PacketDecoder.feed()` via pinned `OpenMuse` (`p1041`) | `TP9`, `AF7`, `AF8`, `TP10` (slices `row[:4]`) | **256 Hz**, 14-bit | µV (`EEG_SCALE = 0.08850637856314472` µV/LSB) | **Live & recorded.** Active default transport (`MUSEBOARD_TRANSPORT=openmuse`). |
| **Sample-relative timestamps** | `openmuse_packets.py` (`_samples * 1_000_000 // 256`) | Per-sample `timestamp_us` | Nominal 256 Hz ticks | Microseconds (`sample-relative`) | **Known gap (`N13`):** Nominal sample counter, not yet calibrated against an independent reference clock; packet loss/order validation still pending (`docs/bluetooth/VALIDATION-TODO.md`). |
| **Local raw capture & markers** | `backend/capture/` (SQLite + local recording files) | Point bookmarks, start/end activity ranges, context labels, edit history | Event-driven | Relative recording seconds + wall clock | **Live.** Opt-in local storage; exact-range CSV export supported. |
| **Offline Welch PSD & relative alpha** | `backend/analysis/spectral.py` (`scipy.signal.welch`) | Per-channel Hann-windowed PSD + exploratory relative alpha + waveform min/max envelopes | Windowed (`WINDOW_SAMPLES`, `STEP_SAMPLES`) | µV²/Hz (density) & `[0..1]` ratio | **Implemented for offline review.** Explicit discontinuity checks for channel changes, clock jumps, and arrival gaps (`> 1.0 s`). |
| **Connection & stale-input status** | `openmuse_session.py` + dashboard | `connecting`, `connected`, `disconnected`, 5s stale-input warning | Event-driven | State enum | **Known gap (`N14`, `N17`):** Electrode contact quality remains explicitly **unknown** until physically verified; sustained auto-off/keepalive behavior (`N17`) remains under investigation. |

---

## 2. Layer B — Available on Muse S Athena via Pinned `OpenMuse.decode` (Not Yet Wired Into MuseBoard)

Verified directly by inspecting the installed `OpenMuse.decode` module in MuseBoard's `.venv` (`SENSORS`, channel tuples, and scaling constants):

| Signal / Stream | OpenMuse `SENSORS` Key & Channels | Rate / Resolution | Scale Constant | What It Measures | Potential Visualizer / Research Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Auxiliary EEG / Aux channels** | `EEG` (tag `18`, 8-ch): `AUX_1`, `AUX_2`, `AUX_3`, `AUX_4` | **256 Hz**, 14-bit | `0.08850637856314472` | Amplified auxiliary / secondary electrode channels (up to 725 µV AC, 1.45 V DC offset) | Extra channels for multi-channel spatial views or auxiliary sensors if wired (`openmuse_packets.py` currently slices `row[:4]`). |
| **fNIRS / PPG Optics (16 channels)** | `OPTICS` (tags `52`/`53`/`54`, 4/8/16-ch): `OPTICS_LO/RO/LI/RI` × `NIR`, `IR`, `RED`, `AMB` | **64 Hz**, 20-bit | `3.0517578125e-05` | Multi-wavelength optical sensing (~850 nm IR, ~730 nm NIR, ~660 nm Red + Ambient) across bilateral frontal optodes | Heart rate (HR), HRV, pulse waveform, SpO₂ proxies, and slow prefrontal hemodynamic / blood-oxygenation trends — **distinct slow-rhythm & pulse visual drivers!** |
| **3-Axis Accelerometer** | `ACCGYRO` (tag `71`): `ACC_X`, `ACC_Y`, `ACC_Z` | **52 Hz**, 16-bit (±2G) | `6.10352e-05` G/LSB | Head tilt, posture, linear motion, sudden head jolts | **Critical artifact-tagging channel** (distinguish physical movement from EEG spikes) + optional motion-reactive visual axis. |
| **3-Axis Gyroscope** | `ACCGYRO` (tag `71`): `GYRO_X`, `GYRO_Y`, `GYRO_Z` | **52 Hz**, 16-bit (±250 dps) | `-0.0074768` dps/LSB | Head angular velocity / rotation | Artifact tagging + optional 3D camera/orientation driver in creative visualizers. |
| **Battery Telemetry** | `BATTERY` (tags `136`/`152`): `BATTERY_PERCENT` | **0.2 Hz** or **1.0 Hz** | Percentage | Remaining battery level | Operational telemetry (status bar / Grafana), not a biosignal driver. |
| **Hardware Device Clock** | `DEVICE_CLOCK_HZ` | **256,000 Hz** (256 kHz) | Clock ticks | On-device packet timing reference | Future `N13` timestamp accuracy & packet-drop detection. |

---

## 3. Layer C — Available via Official LibMuse SDK (`MUSEBOARD_TRANSPORT=libmuse`, SDK 8.0.5 / 8.0.9)

For explicit vendor SDK mode (`backend/acquisition/models.py` targets `8.0.5` on macOS 12.3+ and `8.0.9` on macOS 13.5+):

| LibMuse `MuseDataPacketType` | Content | Availability / Caveats |
| :--- | :--- | :--- |
| **`EEG` / `QUANTIZATION`** | Raw 4-ch (+ aux) EEG & quantization factors | Standard SDK packet |
| **`ACCELEROMETER` / `GYRO`** | 3-axis IMU streams | Standard SDK packet |
| **`PPG` / `OPTICS`** | Optical pulse / fNIRS streams | Hardware & SDK-version dependent (Athena uses LibMuse 8.0.0+) |
| **`BATTERY`** | Battery %, voltage, temperature | Standard telemetry packet |
| **`HSI_PRECISION` / `IS_GOOD`** | Horseshoe electrode-fit quality indicator per sensor (`1`=good, `2`=ok, `4`=bad) | **Needs emission verification (`N14`)** before trusting as ground truth |
| **`ARTIFACTS` (`blink`, `jaw_clench`, `headband_on`)** | Vendor-detected eye blink & jaw clench boolean events | **Opinionated SDK detectors** — useful as artifact tags, not raw neurological signals |
| **`ALPHA/BETA/DELTA/THETA/GAMMA` (`_ABSOLUTE`, `_RELATIVE`, `_SCORE`)** | Vendor-computed log band powers & session-relative scores | SDK-computed derived signals (proprietary smoothing/windowing); MuseBoard's own SciPy/MNE spectral pipeline is more transparent and reproducible |
| **Consumer "Calmness / Bird" score** | Proprietary meditation algorithm | **NOT exposed via LibMuse SDK** (confirmed in `Branch · Branch` research) |

---

## 4. Layer D — Derived Mathematical Features Computable from Muse Raw Streams (Backend Transformation Plugins)

Using Python libraries **already installed in MuseBoard's `.venv`** (`numpy`, `scipy`, `mne`, `mne-lsl`), MuseBoard's backend can compute transparent, versioned, reproducible features from the raw 256 Hz EEG stream:

| Feature Family | Specific Measurable Properties | Typical Frequency / Window | Reversibility / Fidelity |
| :--- | :--- | :--- | :--- |
| **Time-domain** | Instantaneous voltage (µV), windowed RMS amplitude, amplitude envelope (Hilbert), peak-to-peak amplitude, variance / std dev, slope / first derivative, zero-crossing rate | Per-sample or sliding 0.25–2.0 s window | Exact / deterministic from raw EEG |
| **Frequency-domain (Spectral)** | Full FFT / Welch PSD (0.5–100 Hz), band power in **Delta (0.5–4 Hz)**, **Theta (4–8 Hz)**, **Alpha (8–13 Hz)**, **Beta (13–30 Hz)**, **Gamma (30–100 Hz)**, dominant peak frequency, spectral centroid, bandwidth, spectral entropy, band ratios (e.g., Alpha/Beta, Theta/Beta), harmonic peaks | Sliding 1–4 s Hann window (e.g., 256–1024 samples at 256 Hz) | Deterministic & documented (lossy projection of raw waveform) |
| **Time-frequency** | Short-Time Fourier Transform (STFT) spectrogram, Morlet continuous wavelet transform (CWT), instantaneous phase & amplitude (Hilbert transform) | Fine time-frequency grid | Deterministic & documented |
| **Multichannel / Spatial** | Frontal asymmetry (`AF8 − AF7` or log-power ratio), temporal asymmetry (`TP10 − TP9`), left vs. right hemisphere averages (`(TP9+AF7)/2` vs. `(AF8+TP10)/2`), pairwise Pearson correlation, spectral coherence, phase-locking value (PLV), covariance matrix | Sliding window across all 4 electrodes | Deterministic & documented |
| **Differential (Baseline vs. Experiment)** | Point-by-point residual (after optional alignment/DTW), spectral delta (`PSD_exp − PSD_base`), band-power ratio vs. baseline, cross-correlation lag, z-score deviation from baseline distribution | Paired recording or live-vs-baseline reference | Preserves raw baseline & experiment separately |
| **Temporal Events (Opt-in)** | Threshold crossings, sustained dominance duration (e.g., > 5 s persistence), burst/transient onsets, anomaly spikes, IMU-correlated motion artifact flags | Configurable rule + window | Explicit, testable event stream (separate from raw signal) |
| **Non-linear / Higher-order (Future)** | Autocorrelation, phase-space trajectories (`x(t)` vs. `x(t + τ)`), cross-frequency coupling (phase-amplitude coupling), pretrained EEG foundation-model embeddings | Sliding windows | Exploratory branch |
