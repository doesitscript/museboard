# Alternative Options (Deferred — May Revisit Later)

This document records the alternatives we consciously chose **not** to implement
in the initial Marimo + MNE-Python offline exploration lab
(`experiments/eeg-lab/`), so we can revisit any of them cleanly once baseline
signal exploration shows a concrete need.

---

## 1. Notebook & Interactive Environment Alternatives

| Option | Status | Why deferred now | When to revisit |
| --- | --- | --- | --- |
| **Classic JupyterLab (`.ipynb`)** | Deferred | `.ipynb` JSON diffs are noisy in Git and out-of-order cell execution undermines repeatability (`VC-01`). | If we need third-party Jupyter-only widgets (e.g., MNE's Qt/ipywidgets browser) or want to share `.ipynb` files directly with collaborators. |
| **Jupyter + Jupytext (`.py` percent format)** | Deferred | Good middle ground for Git diffs, but still lacks Marimo's automatic reactive DAG execution when dragging DSP parameter sliders. | If we switch back to VS Code's native `.ipynb` runner while wanting clean `.py` diffs. |

---

## 2. Data Format & Source Alternatives

Currently implemented: **Read-only MuseBoard local SQLite (`data/museboard.sqlite`) + NDJSON (`recordings/<id>/samples.ndjson`)** plus a deterministic synthetic capture.

| Option | Status | Why deferred now | When to revisit |
| --- | --- | --- | --- |
| **Recorded CSV files** | Deferred | MuseBoard already exports CSVs on demand, but reading `samples.ndjson` + SQLite directly preserves exact marker metadata and avoids manual export steps. | If importing external datasets or comparing against MuseBoard's exported CSV snippets. |
| **Recorded XDF files (LabRecorder / `pyxdf`)** | Deferred | Requires installing `pyxdf` and an LSL/LabRecorder capture workflow not yet active in MuseBoard. | If we adopt LSL/LabRecorder multi-stream synchronized recording (see `docs/KRIGOLSON-REPLACEMENTS.md`). |
| **Live streaming via LSL (`mne-lsl` / `pylsl`)** | Deferred | Live Bluetooth/LSL streaming belongs to MuseBoard's single hardware-owner acquisition worker; notebooks are scoped to offline discovery first. | When prototyping real-time sliding-window dashboards or replaying captures via `PlayerLSL`. |
| **Live streaming via BrainFlow** | Deferred | Separate transport candidate (`proposal.markdown`); requires hardware validation and unit/clock comparison against pinned OpenMuse. | If evaluating BrainFlow's Muse S Athena board as an independent transport or DSP reference. |
| **Mind Monitor (OSC live stream / CSV exports)** | Deferred | Third-party mobile app format with its own pre-computed band-power/OSC conventions; not our canonical MuseBoard capture source. | If comparing Mind Monitor's built-in band calculations or importing historical Mind Monitor recordings. |

---

## 3. Primary Analysis Alternatives

Currently implemented: **Baseline Welch PSD + gap-honest sliding-window band power (`delta`/`theta`/`alpha`/`beta`/`gamma`) + RMS/bounded drivers + MNE `RawArray` with marker annotations.**

| Option | Status | Why deferred now | When to revisit |
| --- | --- | --- | --- |
| **ERP (Event-Related Potential) epoching & averaging** | Deferred | Requires tightly synchronized stimulus/event timing (sub-10 ms jitter); current MuseBoard markers are human-clicked or coarse activity intervals, not hardware-synced stimulus triggers. | Once we have repeatable time-locked events (or an LSL/game-event trigger stream) and want `mne.Epochs` + evoked averages. |
| **MNE Annotations → Events (`mne.events_from_annotations`)** | Deferred | `loader.to_mne_raw()` already attaches MuseBoard point/range markers as `mne.Annotations`, but we have not yet wired `mne.events_from_annotations(raw, chunk_duration=...)` into `mne.Epochs`. | Next step for condition-level analysis: `chunk_duration=2.0` splits long MuseBoard range markers (e.g., `eyes_closed`) into fixed-length epochs for grouped PSDs or rejection; annotating detected gaps as `BAD_gap` also lets `mne.Epochs(..., reject_by_annotation=True)` skip gaps automatically. |
| **AutoReject (`autoreject` for MNE-Python)** | Deferred | Automated epoch rejection can hide real noise before we inspect raw Muse artifacts. **4-channel Muse caveat:** `autoreject` enforces `len(picks) >= 4` (Muse sits right on the boundary) and local `AutoReject` relies on 3D montage spatial interpolation across neighbors (`set_montage(...)`), which can be unstable with only 4 sparse electrodes. | After inspecting raw artifacts and building fixed-length epochs via `mne.events_from_annotations`: test **global thresholding first** (`autoreject.get_rejection_threshold(epochs)` → `epochs.drop_bad(reject=reject)`), which avoids spatial interpolation; only test local `AutoReject(n_interpolate=[1], ...)` with a standard 10–20 montage if needed. |
| **Other artifact cleaning (EOG/EMG rejection, ICA, ASR, contact-quality gating)** | Deferred | Automated cleaning (especially ICA on only 4 channels) can remove real signal or distort sparse Muse recordings before baseline noise profiles are understood. | After inspecting raw/bandpass captures in `01_eeg_explorer.py` and seeing which artifacts (blinks, jaw clenches, 60 Hz mains, electrode lift) actually dominate. |
| **Time-frequency wavelets (Morlet / multitaper spectrograms)** | Deferred | Higher complexity than Welch PSD; Welch is easier to trace and directly matches MuseBoard's existing `backend/visualization/transforms/welch_psd.py`. | When inspecting short transient events (< 1 s) where fixed-window Welch time/frequency trade-offs are too coarse. |
| **Cross-channel / two-source metrics (L/R asymmetry, coherence)** | Deferred | Starter notebook focuses on single-channel clarity first so scaling and gap rules are verified. | Immediately after single-channel curves look trustworthy — easy second notebook (`02_channel_comparison.py`). |

---

## 4. Expressive Visual Sandbox Alternatives

| Option | Status | Why deferred now | When to revisit |
| --- | --- | --- | --- |
| **Purpose-built uniform-driven WebGL2 / GLSL or Canvas2D sandbox** | Deferred | Still on hold while `DOE-104` evaluates Butterchurn Route A in `museboard-doe-83`. | Once notebook exploration identifies 4–6 clean, repeatable EEG drivers and we want a zero-hidden-AGC, zero-RNG expressive visual layer without maintaining per-preset Butterchurn adapters. |

---

## 5. Implementation Guide & Reference Links

- **Video implementation guide (user-supplied reference):** https://www.youtube.com/watch?v=31N8WHioQ3U
- **Community MNE notebook — *Converting between Events arrays and Annotations objects* (`plot_20_events_from_raw`):** https://notebook.community/mne-tools/mne-tools.github.io/dev/_downloads/6684371ec2bc8e72513b3bdbec0d3a9f/plot_20_events_from_raw
  - **Why this community doc matters:** The practical workflow for deciding when to keep `mne.Annotations` versus converting to an `Events` array is clearest in this community notebook rather than only the official API docs.
  - **What to implement if we try this approach:**
    1. Keep **`mne.Annotations`** on `Raw` to leverage MNE's **annotation-aware** functions that automatically omit spans of data overlapping bad/gap annotations (e.g. `BAD_gap`).
    2. Convert to an **`Events` array** when epoching continuous data via `events_from_annot, event_dict = mne.events_from_annotations(raw)` (passing an explicit `event_id` dict when we want stable integer codes per label).
    3. Use **`chunk_duration`** in `mne.events_from_annotations(raw, chunk_duration=...)` to generate equally spaced events inside each annotation span (such as MuseBoard's multi-second range markers), or use MNE's `fixed-length-events` helper (`mne.make_fixed_length_events`) for equally spaced events across continuous data.
- **AutoReject for MNE-Python:** `autoreject` (`get_rejection_threshold` for global peak-to-peak rejection on low-channel setups; `AutoReject` for local channel repair/interpolation when montage + channel density support it).

