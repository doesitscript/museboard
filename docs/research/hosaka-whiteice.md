# Hosaka / WhiteICE & `dinrhiw2` Research Dossier

> **Reviewed:** December 9, 2026  
> **Primary targets inspected:**
> - Homepage: <https://www.hosaka.fi/>
> - Referenced Windows installer (metadata/listing only; **not downloaded or executed**): [`WhiteICE v1.42b Setup.exe`](https://www.hosaka.fi/files/WhiteICE%20v1.42b%20Setup.exe)
> - Wiki (`hosaka.fi/wiki/`): <https://www.hosaka.fi/wiki/> (MediaWiki `api.php?action=query&list=allpages` confirmed 3 total pages: `Main Page` `oldid=42` edited `2026-09-06`, `Measurements` `oldid=43` edited `2026-09-06`, `WhiteICE version information` `oldid=55` edited `2026-09-17`)
> - Disclaimers page: <https://www.hosaka.fi/reasons.html>
> - Linked-libraries license archive (inspected in memory): <https://www.hosaka.fi/files/licenses.tar.bz2>
> - Author: **Tomas Ukkonen** (GitHub: <https://github.com/cslr>)
>
> **Lookup tooling note:** Context7 (`ctx7`) was queried for both `whiteice` and `dinrhiw2`; neither is indexed in Context7. Findings below come from read-only HTTP fetches of `hosaka.fi`, the MediaWiki API, and GitHub API/raw source headers. **No binary was executed and no external code was copied into MuseBoard.**

---

## 1. What Hosaka & WhiteICE Do

**WhiteICE** and **Hosaka** are experimental, closed-source freeware applications by Finnish ML researcher Tomas Ukkonen designed for **EEG-guided adaptive sensory stimulation** (primarily audio, with visual/picture modes in Hosaka). Instead of playing fixed binaural/isochronic tracks, they measure a user's live EEG stream and run machine learning loops to adjust stimulation parameters toward a selected EEG objective.

| Aspect | **WhiteICE** (`v1.42b` current; `v1.43b` in dev) | **Hosaka** (`v3.10b`, `v2.06b`, `v1.26b` — inactive) |
| :--- | :--- | :--- |
| **Core loop** | **Online reinforcement learning (RL):** plays background sound stimulation while you use your computer and continuously adapts from live EEG. | **Offline ML optimization:** collects hours of EEG response measurements first (e.g., 10–11+ hours for `v3.10b`), trains a larger model for hours, then plays a static non-adapting model. |
| **Stimuli** | Simple synthesized sounds learned from scratch (`TODO`: music generation + pre-trained baseline database to skip cold-start). | Audiovisual stimuli, including picture stimuli whose feature vectors feed response-prediction models. |
| **Targets** | Concentration (`--concentration`), intelligence proxy (`--intelligence`), relaxation / sleep. | Concentration, relaxation, sleep, error reduction targets. |
| **Platforms** | Windows 64-bit GUI (`WhiteICE v1.42b Setup.exe`) & CLI; Linux 64-bit CLI. | Windows 64-bit CLI/GUI; Debian 12/13 `.deb` & Linux 64-bit CLI. |
| **License / source** | **Closed-source freeware (beta).** Homepage notes it links non-GPL libraries (e.g., `cuda-opencl-12-6`, FFmpeg `libavcodec`/`libavformat`, `libfluidsynth`, `libjack`, `libasound` in `licenses.tar.bz2`). | **Closed-source freeware (beta).** |

### Hardware Requirements & Candid Author Caveats (`reasons.html`)

- **Requirements:** An EEG device (homepage lists InteraXon Muse 2 via Mind Monitor, BrainAccess HALO/MINI via LSL, Emotiv), a fast multicore CPU (`16–32+` hardware threads recommended), and full-range speakers in a quiet room.
- **Small, inconsistent effects:** Reported effects are typically **1–5%** (often ~3%) and frequently `0%` or even negative (`-0.37%` noted in a 149-minute `v1.41b` run).
- **Metric vs. cognition gap:** `reasons.html` explicitly warns that nudging an EEG metric by 1–3% does **not** prove improved real-world cognitive performance (suggesting 5–10% might be needed, and still unverified).
- **Long sessions & fatigue:** Requires hours of stimulation/training; actively focusing on audiovisual stimuli for hours is tiring, and eye blinks/movement contaminate EEG.
- **Safety warning (`reasons.html`):** *"Not for people with epilepsy. Flickering lights and sounds."* Explicitly **not a medical device**.

---

## 2. How It Works Technically (Wiki Crawl + Changelog Analysis)

### A. Ingestion Interfaces (`Main Page` & `WhiteICE version information`)

1. **Lab Streaming Layer (`LSL`):**
   - Command examples:
     - `whiteice --measure --device=lsl --concentration --lsl-channels=4`
     - `whiteice --measure --device=lsl --intelligence --lsl-channels=8` (author notes 8 channels—e.g., BrainAccess MINI EEG—are recommended when maximizing an approximate small-world graph index).
   - Listens by default for LSL stream names `"EEG"`, `"Eeg"`, or `"eeg"`; `v1.41b` added `--lsl-stream-name=<string>` for non-standard stream names.
2. **InteraXon Muse via Mind Monitor (`OSC`):**
   - Mind Monitor streams OSC over Wi-Fi to the host computer's IP on **UDP port `4545`**.
   - Ingested with `whiteice --measure --device=mindmonitor --concentration` (fixed 4 channels).

### B. Evaluation Metrics (`Measurements` Wiki Page)

| Metric | Definition from Wiki |
| :--- | :--- |
| **`average change`** | Primary metric: mean change in reinforcement reward caused by non-random policy actions (positive values indicate the policy is improving the target). |
| **`policy vs random percentage`** | Percentage improvement of learned policy actions compared against random control stimuli. |
| **`linear distance change`** | How much closer the linear-model final policy value is compared to the linear-predicted final value of random stimulation. |

### C. Algorithm Evolution & Empirical Lessons (`WhiteICE version information`, `v1.37b`–`v1.43b`)

- **Stimulation interval (`5000 ms` vs. `500–1000 ms`):** Short `250ms` / `500ms` / `1000ms` intervals yielded weak or unstable results (`~1%` or worse), whereas **`5000ms` (5s)** intervals (and `10s` tests) produced more consistent `2–5%` effects vs. random.
- **Forgetting window (`30 min` → `60 min` → `3 hr`):** EEG baselines drift across multi-hour sessions (non-stationarity). WhiteICE added a sliding forgetting window so stale measurements age out of RL replay/training (`30 min` in `v1.39b` / `v1.41b`, `3 hr` tested in `v1.40b`).
- **Adding target variance to state (`v1.40b`):** Including variances of target terms in the RL state vector allowed narrower networks (`width=64`) on `"lsl fft concentration"` to match earlier `3–5%` results.
- **RL & architecture tuning (`v1.41b`–`v1.43b`):** Tested `tau` soft-update rates (`0.02` → `0.1` → `0.2`), network `deepness` (`3` → `5` → `10`), `4 step history` temporal context (noted as slow), and suspected preprocessing bugs in RIFL dataset creation (`v1.43b` TODO).
- **Engineering lessons in changelog:** Fixed a `--save-video` out-of-memory bug caused by buffering video frames before encoding (`v1.40b`), and resolved multi-threaded Windows GUI crash bugs (`v1.41b`).

---

## 3. Author Source Code Audit (`github.com/cslr`)

While the WhiteICE/Hosaka application binaries are closed-source, Tomas Ukkonen publishes the underlying C++ ML/RL engine and supporting DSP/EEG repositories under `github.com/cslr`:

| Repository | Inspected Revision & Date | License | What It Contains & Technical Findings |
| :--- | :--- | :--- | :--- |
| [`cslr/dinrhiw2`](https://github.com/cslr/dinrhiw2) | `16ab12426ec0` (`2025-09-08`) | **GPLv3** (or paid commercial) | Core C++ linear algebra, deep learning, and reinforcement learning library (`namespace whiteice`). Inspecting [`src/reinforcement/RIFL_abstract4.h`](https://github.com/cslr/dinrhiw2/blob/16ab12426ec0/src/reinforcement/RIFL_abstract4.h) confirms WhiteICE's RL engine is a **recurrent continuous-action, continuous-state actor-critic (DDPG)** based on Lillicrap et al. (ICLR 2016, *"Continuous Control With Deep Reinforcement Learning"*). Its `rifl4_datapoint` struct stores `state`, `newstate`, `recurrent`, `recurrent_new`, `action`, `distance`, `reinforcement`, `reinforcement_pure`, and an explicit `bool random` exploration flag—which directly powers the `policy vs random %` metric. Also includes Bayesian neural networks (HMC), L-BFGS, recurrent nets, and Barnes-Hut t-SNE. |
| [`cslr/dinrhiw2-private`](https://github.com/cslr/dinrhiw2-private) | `0b5aded5eb45` (`2026-11-28`) | **GPLv3** (or paid commercial) | Active development fork (note: `README` warns `master` is outdated relative to `RBM_test`; recent commits explore global optimizers and neural-net local minima). |
| [`cslr/liblsl`](https://github.com/cslr/liblsl), [`cslr/iir1`](https://github.com/cslr/iir1), [`cslr/kissfft`](https://github.com/cslr/kissfft), [`cslr/blis`](https://github.com/cslr/blis) | `2020`–`2026` | Mixed (`MIT`, `BSD`, `NOASSERTION`) | Author forks/dependencies for LSL streaming, real-time C++ IIR DSP filtering, FFTs, and CPU BLAS linear algebra. |
| [`cslr/neuromancer`](https://github.com/cslr/neuromancer) | `bf72c4b0d69a` (`2021-12-18`) | **Proprietary read-only** (*"cannot compile or use source code"*) | Earlier Java/SWT GUI for Resonanz EEG manipulation software. **Do not copy or compile.** |
| [`cslr/maximpact`](https://github.com/cslr/maximpact) | `1cf59874dec2` (`2016-11-17`) | Unspecified (none) | Earlier InteraXon Muse neuromarketing optimizer GUI. **Do not copy.** |

---

## 4. Potential Feature Roadmap Ideas for MuseBoard (Triaged)

### Bucket A — Strong Candidates for MuseBoard's Roadmap
*Align cleanly with MuseBoard's open-source Python/React stack, single BLE owner (`AcquisitionService`), and reversible boundaries:*

| Candidate Feature | Inspired By (WhiteICE / `dinrhiw2`) | How It Fits MuseBoard |
| :--- | :--- | :--- |
| **1. Configurable LSL Outlet (`--lsl-stream-name`, 4/8 ch)** | `--device=lsl`, `--lsl-channels=4\|8`, `--lsl-stream-name` | Attach an optional LSL outlet to `backend/visualization/workbench_bridge.py` (`ExternalWorkbenchBridge`) so external tools (`MNE-LSL`, `LabRecorder`, or external DSP apps) receive `TP9..TP10` (and `AUX_1..4` after `DOE-89`) without opening competing BLE connections. |
| **2. Mind Monitor OSC UDP Bridge (port `4545`-compatible)** | `--device=mindmonitor` (UDP OSC on port `4545`) | Optional OSC bridge on `ExternalWorkbenchBridge` (outlet for TouchDesigner/creative tools, or optional inlet for phone-captured sessions when the Mac isn't running BLE). |
| **3. Baseline-vs-Activity Effect-Size Scorecard** | `Measurements` wiki (`average change`, `policy vs random %`, `linear distance change`) | Upgrade offline Observation Review (`backend/analysis/`) to compare a tagged activity interval against a baseline/control interval using explicit mean delta, `% change vs. baseline`, and session linear drift—rather than raw band averages alone. |
| **4. Feature Variance + Rolling Baseline ("Forgetting Window")** | `v1.39b`–`v1.40b` forgetting window (`30–180 min`) & target variance state | Include rolling-window band-power variance alongside mean power, and support a configurable rolling baseline forgetting window for `Session Score` normalization so multi-hour sessions stay calibrated despite electrode drift or fatigue. |
| **5. Selectable 2s / 5s / 10s Epoch Window Presets** | `v1.38b`–`v1.41b` finding that `5000ms` windows outperformed `500ms–1000ms` | Expose selectable window/epoch lengths (`2s`, `5s`, `10s`) in offline spectral review and Welch smoothing so noisy sub-second fluctuations don't dominate slow state comparisons. |
| **6. Exploratory Multi-Channel Connectivity Metrics** | `v1.40b`–`v1.41b` 8-channel approximate small-world index | After `AUX_1..4` wiring (`DOE-89`), add optional pairwise coherence / phase-locking / graph summaries in `backend/analysis/` (labeled strictly as exploratory signal metrics, never "intelligence"). |
| **7. Strict Streaming / Bounded Export Buffers** | `v1.40b` `--save-video` OOM fix | Ensure any future telemetry, `.mcap`, or media exporters stream incrementally with bounded ring buffers so multi-hour `N10` runs never blow memory. |

### Bucket B — Future Experiments Requiring Approved Design & Safety Review
*Outside currently approved MuseBoard scope per `AGENTS.md`:*

- **Closed-loop audio neurofeedback / generative ambient soundscapes:** WhiteICE's own wiki notes that starting RL from scratch takes hours and suggests pre-trained baselines + generative music instead of plain tones. Any audio feedback in MuseBoard requires an approved design, explicit non-medical framing, and clean separation from capture/analysis.
- **Stimulus-tagged visual/media trial markers:** Inspired by Hosaka's picture-stimulus mode—recording exact visual stimulus onset/offset markers in MuseBoard's marker store for controlled ERP/spectral comparisons (blocked on passing `N13` timing validation first).

### Bucket C — Explicitly Do **Not** Adopt

- **Wrapping closed-source WhiteICE binaries or copying `dinrhiw2` / `neuromancer` code:** Incompatible licensing (`GPLv3` / proprietary read-only / closed-source freeware) and C++/binary coupling conflict with MuseBoard's MIT/open Python stack.
- **Flickering/flashing light stimulation without safety engineering:** Explicit photosensitive epilepsy risk (`reasons.html`).
- **Clinical or cognitive claims:** Never present small (`1–5%`) spectral shifts as "intelligence enhancement" or medical/psychiatric treatment.
