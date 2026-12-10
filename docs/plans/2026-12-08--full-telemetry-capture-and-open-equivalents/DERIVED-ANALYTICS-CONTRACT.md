# DOE-89 Open Derived Analytics Contract (Spectral, Session Score, Artifacts & Contact Candidates)

Status: **design refinement for Cycle 004 review (`F05`, `F06` refined; no implementation approved)**.
Scope: **DOE-89 Phase 4 open-source derived analytics** (`F05`, `F06`).
Dependencies: `NumPy 2.5.5` and `SciPy 1.18.1` (already declared in [pyproject.toml](../../../pyproject.toml#L14-L15); `MNE` is NOT installed or required).

---

## 1. Versioned Spectral Math & Session-Score Baseline (`F05`)

### 1.1 Preservation of Existing Review & Visualization Contracts (Accepted)

1. [backend/analysis/models.py](../../../backend/analysis/models.py), [backend/analysis/spectral.py](../../../backend/analysis/spectral.py), [backend/analysis/review.py](../../../backend/analysis/review.py), and `/api/captures/{capture_id}/reviews` remain **100% unchanged** (`activity_summary_v1`, `1024/512`, Alpha `8–13 / 1–40 Hz`). Saved v1 `Review` files reopen with identical content hashes and `alpha_relative`.
2. [backend/visualization/transforms/welch_psd.py](../../../backend/visualization/transforms/welch_psd.py) (`welch_psd@1.0.0`, `256/32`) remains **100% backward-compatible**.

### 1.2 Shared Versioned 5-Band Engine (`spectral_bands_v2@1.0.0` in `backend/analysis/bands_v2.py`)

| Parameter | Exact Fixed Value | Rationale |
| :--- | :--- | :--- |
| `fs` | `256.0 Hz` *(nominal)* | Matches MS-03 nominal EEG rate (`N13` open). |
| `window_samples` | `512` (`2.0 s`) | `Δf = 0.5 Hz` exact bin alignment on every canonical band boundary (`0.5, 4.0, 8.0, 13.0, 30.0, 100.0 Hz`). |
| `hop_samples` | `64` (`0.25 s`, `4 Hz` emit) | Smooth 4 Hz cadence for live telemetry and causal baseline. |
| `window` / `detrend` / `scaling` | `"hann_periodic"` / `"constant"` / `"density"` | SciPy 1.18.1 `scipy.signal.welch` in `µV²/Hz`. |
| `integration` | `np.trapezoid(density[mask], x=freqs[mask])` | Closed intervals `[f_lo, f_hi]` partitioning `[0.5, 100.0] Hz` cleanly with zero gaps/overlaps: $\sum_{b=1}^5 P_b \equiv \int_{0.5}^{100.0} \text{PSD}(f)\,df$. |
| `MIN_POWER_FLOOR` | `1e-12 µV²` | Guard against zero denominator or `log10(0)`. |

- **Bands (closed `[lo, hi]`):** `delta [0.5, 4.0]`, `theta [4.0, 8.0]`, `alpha [8.0, 13.0]`, `beta [13.0, 30.0]`, `gamma [30.0, 100.0]` Hz (50/60 Hz mains sensitivity disclosed in provenance warnings).
- **Channels:** Primary `TP9`, `AF7`, `AF8`, `TP10` + `post_fft_power_mean` (`mean(PSD(valid_channels))`).
- **Metrics:** `absolute_uv2` ($P_b \ge 0$), `absolute_log10` ($\log_{10}(\max(P_b, 10^{-12}))$, `None` when `"flat"`/`"zero_power"`), `relative` ($P_b / \sum_k P_k \in [0, 1]$, `None` when flat or total $\le 10^{-12}\ \mu\text{V}^2$).

### 1.3 Causal Session-Score Baseline (`session_score_v1@1.0.0`), Scopes & Recoverable Drop Handling

1. **Formula (`session_score_v1`):**
   - Feature: $L_{c,b}(t) = \log_{10}(\max(P_{c,b}(t), 10^{-12}))$.
   - Bounded causal history buffer $H_{c,b}$ (`deque(maxlen=240)`, warmup minimum `N_min = 20` valid prior windows).
   - Window $t$ is scored against $H_{c,b}$ built from **strictly prior** valid windows `[t-240 .. t-1]` BEFORE appending $L_{c,b}(t)$ (for `"frozen_after_warmup"`, $H_{c,b}$ freezes once `len(H) == 20`).
   - When `len(H) >= 20`: $m = \text{median}(H)$, $s_{\text{iqr}} = (\text{Q}_{75}(H) - \text{Q}_{25}(H)) / 1.3489795$ (`method="linear"`). If $s_{\text{iqr}} \ge 10^{-9}$, $s = s_{\text{iqr}}$; else if $\text{std}(H, \text{ddof}=0) \ge 10^{-9}$, $s = \text{std}(H)$; else `score_status = "constant_baseline"`, `session_score = None`. When valid:
     $$z = \frac{L_{c,b}(t) - m}{s}, \qquad \text{session\_score}(t) = \frac{1}{1 + \exp(-z / 1.5)} \in (0.0, 1.0)$$
2. **Reproducible Baseline & Window Origins (`live_session` vs. `capture_aligned` vs. Retrospective Ranges):**
   - `LiveTelemetryAnalytics` runs two explicit, non-conflated scopes when a capture is active:
     1. **`live_session` (`scope="live_session"`, `elapsed_origin="live_session_start"`, `baseline_origin="live_session_start"`):** starts on BLE `start_session` (`run_id`), runs continuously for live UI inspection. Explicitly **not** equated to mid-run capture offline scores.
     2. **`capture_aligned` (`scope="capture_aligned"`, `elapsed_origin="capture_start"`, `baseline_origin="capture_start"`):** created when `CaptureManager.start()` begins (whether at `t=0`, mid-session at `t=30 s`, or Capture #2!) with a fresh 512-sample ring and fresh baseline $H = []$, receiving the exact same captured EEG frames (`effective_observed_monotonic_sec - capture_origin`) and discontinuities written to `samples.ndjson`. Destroyed when `stop_capture()` completes.
   - **Range window selection & bounded replay extent (`full_support_within_range`):**
     - A 512-sample (`1.99609375 s` nominal) window $W_k$ with support `[window_start_elapsed_sec, window_end_elapsed_sec]` belongs to retrospective range `[range_start, range_end]` **iff `window_start_elapsed_sec >= range_start` AND `window_end_elapsed_sec <= range_end`** (never reading or peeking at samples past `range_end`; preserves legacy range CSV boundary discipline).
     - *Counterexample reconciliation:* On `[10.0 s, 25.0 s]` at `256 Hz` (`512/64` grid), a window centered at `24.5 s` spans `[23.5 s, 25.49609375 s]`; because `window_end_elapsed_sec = 25.49609375 s > 25.0 s`, it is **excluded** under `full_support_within_range` and never emitted from a replay capped at `25.0 s`.
     - Under **`"capture_causal"`** *(default)*: offline review replays `samples.ndjson` (and aligned auxiliary streams) from `elapsed = 0.0` strictly up to `elapsed <= range_end` on the `capture_aligned` `512/64` grid and causal $H$, emitting every window $W_k$ whose full support lies inside `[range_start, range_end]` (`pre_range_context_used = True`, `window_selection_rule = "full_support_within_range"`).
     - Under **`"range_local"`**: offline review reads ONLY `[range_start, range_end]` (`pre_range_context_used = False`), resets the `512/64` grid and $H$ at the first sample `>= range_start`, and emits complete windows with `window_end <= range_end` (requiring 20 valid windows inside the range before scoring).
   - **Live vs. offline equality preconditions (explicitly qualified):**
     - Window-by-window equality (`abs_tol <= 1e-9, rel_tol <= 1e-9`) between `capture_aligned` live snapshots and offline `telemetry-reviews` (and between full-capture offline and `"capture_causal"` range offline over the matching `full_support_within_range` window subset) holds **iff** both runs consume the exact same input samples, discontinuities, `BandsV2Params`, `baseline_mode`, and alignment state with **zero live analytics consumer drops (`analytics_drop_count_total == 0` for EEG, and zero IMU drops for `head_motion` / artifact-confounded contact)**.
     - When live consumer drops omit frames that the raw recording (`samples.ndjson` / `imu.ndjson`) safely preserved, offline replay computes valid windows over the complete raw recording (never fabricating or reproducing omitted live consumer frames), while live snapshots mark `live_offline_parity_status = "diverged_live_consumer_drops_occurred"` (instead of `"comparable_zero_consumer_drops"`). Consumer drops remain strictly separate from persisted `hardware_ble_discontinuity`.
3. **Recoverable, Consumable Drop Invalidation (Fixes Cumulative Poisoning):**
   - Maintain cumulative `analytics_drop_count_total: int` (diagnostic) separately from a consumable per-stream boolean `pending_eeg_drop_gap: bool`.
   - When `eeg_queue` overflows, set `pending_eeg_drop_gap = True` and increment `analytics_drop_count_total`.
   - On the next worker drain, **consume `pending_eeg_drop_gap = False`**, flush the 512-sample EEG buffer, emit one `"gapped"` snapshot with `analytics_drop_in_window = True` (`session_score = None`, $H$ untouched), and resume accumulating fresh contiguous samples. **After 512 contiguous post-drop samples, normal `"valid"` spectral & `session_score` outputs recover cleanly** (a single drop never poisons the rest of the session!).
   - Physical discontinuities (`physical_discontinuity_before != "none"`, `continuity_epoch` change, `host_arrival_gap > 1.0 s`, or channel-layout change) likewise flush the 512-sample buffer and emit `"gapped"` without updating $H$, then recover after 512 contiguous valid samples.
   - Live `freshness` transitions to `"stale"` when `time.monotonic() - last_eeg_observed_monotonic_sec > 2.0 s` (`"ended"` on session stop).

### 1.4 Bounded Offline `telemetry-reviews` Report, Checksums & Reopen Contract

Sibling endpoints in [backend/analysis/api.py](../../../backend/analysis/api.py) (completely separate from v1 `/reviews`):
- `POST /api/captures/{capture_id}/telemetry-reviews` (`TelemetryReviewRequest`: `range_id: str | None = None`, `baseline_mode: Literal["causal_rolling", "frozen_after_warmup"] = "causal_rolling"`, `range_baseline_policy: Literal["capture_causal", "range_local"] = "capture_causal"`, `extra="forbid"`)
- `GET /api/captures/{capture_id}/telemetry-reviews`
- `GET /api/captures/{capture_id}/telemetry-reviews/{report_id}`

**Contract & Safety Parity with `backend/analysis/review.py`:**
- **Active capture rejection:** Reject `POST` with `409 CaptureError` when `capture.status == "recording"` or writer is not `done`.
- **Path & storage guards:** Validate `CAPTURE_ID` (`[0-9a-f]{32}`) and `REPORT_ID` (`[0-9a-f]{64}`), reject symlinks, and enforce `validate_private_storage_root(captures.root, PROJECT_ROOT)` (`CAPTURE-AND-PRIVACY-CONTRACT.md` §2.6).
- **Bounded reading & integrity verification:** Cap `MAX_SELECTED_SAMPLES = 1_000_000`, `MAX_WINDOWS_V2 = 15_618`, `MAX_TELEMETRY_REPORT_BYTES = 16 MiB`. Support `allow_partial=True` on `"failed"` / `"interrupted"` captures (omitting partial final line with explicit warning). Compute `sha256` and check `_file_identity()` before/after reading for `samples.ndjson` AND every consulted optional stream (`imu.ndjson`, `drl_ref.ndjson`, `discontinuities.ndjson`), recording `source_sha256s: dict[str, Digest]`. Verify `source_sample_count == capture.sample_count` (or truncated-tail count when `allow_partial`).
- **Immutable publication & reopen:** Compute `id = sha256(content excluding id, created_at)`, publish atomically (`0o600`, `NamedTemporaryFile` + `fsync` + `os.link`) to `recordings/<capture-id>/analysis/telemetry_<report_id>.json` (distinct `telemetry_` prefix guarantees `backend/analysis/review.py:297` `list_reviews()` ignores v2 telemetry reports!). Reopen via `get_telemetry_review()` validates `report_id`, `capture_id`, and `_report_id(..., from_saved=True)` without re-reading raw signals or later marker edits.
- **Provenance fields (`TelemetryReview`):** `schema_version: Literal[1] = 1`, `algorithm_version: Literal["telemetry_analytics_v1"] = "telemetry_analytics_v1"`, `spectral_engine: Literal["spectral_bands_v2@1.0.0"]`, `score_engine: Literal["session_score_v1@1.0.0"]`, `detectors_engine: Literal["detectors_v1@1.0.0"]`, `capture_id`, `capture_status`, `range_id`, `baseline_mode`, `range_baseline_policy`, `window_selection_rule: Literal["full_support_within_range", "full_capture"]`, `pre_range_context_used: bool`, `source_sha256s`, `partial_tails: dict[str, bool]`, `markers` (snapshotted at generation time, including revisions), `labels`, `warnings`, `windows` (bounded summary series `<= MAX_WINDOWS_V2`, each carrying per-band `score_status` and `session_score`), `summary_bands`, `artifact_summary`, `contact_summary`.

### 1.5 `F05` Proving Cases (Planned for Post-Approval Implementation)

- Pure tones (`2, 6, 10, 20, 40 Hz`), edge sum equality (`sum(5 bands) == trapz([0.5, 100.0])` within `1e-12`), `c^2` vs. scale invariance, flat/zero-power/constant-baseline cases, and per-band `score_status` mixed constant + valid channels.
- **Mid-run capture & Capture #2 parity (zero consumer drops):** Connect at `t=0`, stream 30 s (`live_session` warms up), start Capture #1 at `t=30 s` → `capture_aligned` live (`comparable_zero_consumer_drops`) matches offline `POST /telemetry-reviews` within `<= 1e-9` across all windows while `live_session` remains distinct; stop Capture #1, start Capture #2 at `t=60 s` → Capture #2 `capture_aligned` matches Capture #2 offline within `<= 1e-9`.
- **Range support & parity cases:**
  - Window centered at `24.5 s` (ends at `25.49609375 s > 25.0 s`) is **excluded** from `[10.0 s, 25.0 s]` under `full_support_within_range` without reading past `25.0 s`.
  - Range ending on an exact hop boundary (`window_end == range_end`) is included.
  - Full-capture offline vs. `"capture_causal"` range offline match identically (`<= 1e-9`) over the `full_support_within_range` subset; `"range_local"` resets grid & $H$ at `range_start`. Test `"frozen_after_warmup"` vs. `"causal_rolling"`.
- **Consumable drop recovery & live/offline divergence:** Complete raw capture (`samples.ndjson`) while injecting 1 live `eeg_queue` overflow → live emits one `"gapped"` snapshot, marks `live_offline_parity_status == "diverged_live_consumer_drops_occurred"`, and recovers to `"valid"` after 512 contiguous post-drop samples (`analytics_drop_count_total == 1`); offline `telemetry-reviews` still produces valid windows from the complete raw recording without inventing live drop behavior.
- **Bounded report & reopen:** `failed`/`interrupted` capture with partial tail, `_file_identity` change rejection, marker edit changing `markers` snapshot → distinct `report_id`, reopen invariance, and v1 `list_reviews()` / `get_review()` untouched.

---

## 2. Transparent Artifact & Contact Candidates (`F06`)

### 2.1 Typed Multi-Stream Ingress, Thread Lifecycle & Per-Stream Isolation

- `LiveTelemetryAnalytics` (`backend/analysis/live_runner.py`) is owned by `AcquisitionService` lifespan (`start()` on startup, bounded `close(timeout=2.0)` on shutdown) and attaches via `register_telemetry_observer("live_analytics", ..., include_raw_debug=False)` — **zero dependency on Visualization Workspace or any browser tab**.
- **Dedicated bounded queues (per stream):**
  - `eeg_queue: deque` (`maxlen=1024`)
  - `imu_queue: deque` (`maxlen=512`)
  - `drl_ref_queue: deque` (`maxlen=256`)
  - `control_queue: deque` (`maxlen=64`)
- Each queue maintains its own consumable `pending_drop_gap` boolean and cumulative drop counter. An `imu_queue` overflow marks only `head_motion` `"unknown_gapped"` (consumably recovering after `1.0 s` of valid IMU) without invalidating EEG spectral windows!
- Background daemon worker thread (`museboard-analytics`) computes `spectral_bands_v2`, `session_score_v1`, and `detectors_v1`, then marshals `DerivedAnalyticsSnapshot` onto the FastAPI/asyncio event-loop thread via `loop.call_soon_threadsafe(...)`.

### 2.2 Strictly Causal Alignment & Batch Coverage Guard (Identical Live & Offline)

For every 512-sample (`2.0 s`) EEG window spanning canonical observation times `[t_start, t_end]` ending at `(t_end, seq_end)`:

- **Strictly causal selection rule (zero `+0.10 s` future lookahead):**
  Select auxiliary samples `(t_aux, seq_aux)` satisfying:
  $$t_{\text{start}} - 0.10 \le t_{\text{aux}} \le t_{\text{end}} \quad \text{AND} \quad (t_{\text{aux}}, \text{seq}_{\text{aux}}) \le (t_{\text{end}}, \text{seq}_{\text{end}})$$
  Deterministically tie-ordered by `(t_aux, seq_aux, sample_in_subpkt)`. Both live emission (at the moment `t_end` completes) and offline replay apply this exact causal predicate, so **neither engine ever peeks at `> t_end` samples** and there is zero watermark-stall deadlock!
- **Coverage & freshness guard (closes shared-timestamp batch loophole):**
  - **IMU (`52 Hz` nominal) valid iff ALL 4 hold:**
    1. `sample_count >= 52`
    2. Distinct arrival span `(max(t_imu) - min(t_imu)) >= 0.80 s` *(rejects 52 samples stuffed into one shared arrival timestamp!)*
    3. Freshness `(t_end - max(t_imu)) <= 0.50 s`
    4. Zero IMU `physical_discontinuity_before != "none"` or `pending_imu_drop_gap` inside the window.
  - Otherwise `head_motion.triggered = None` with explicit status: `"unknown_missing_stream"` (0 samples ever), `"unknown_insufficient_coverage"` (`< 52` samples or span `< 0.80 s`), `"unknown_stale"` (`t_end - max(t_imu) > 0.50 s`), or `"unknown_gapped"`.
  - **Stage 3B `drl_ref` (`32 Hz`, only when `status == "decoded_unvalidated"`):** requires `sample_count >= 32`, span `>= 0.80 s`, `(t_end - max(t_drl)) <= 1.0 s`, and no gap; during Stage 3A (`"undecoded_pending_spec"`), reports `"unavailable_pending_spec"` (`None`).

### 2.3 Normative Versioned Candidate Formulas & Status Rules (`detectors_v1@1.0.0`)

*(Authoritative single specification; replaces prior abbreviated summary while keeping all causal alignment, queue, and `sync_anchors.py` separation rules intact.)*

- **Tri-state & honesty invariants:**
  - `triggered: True` (`"triggered"`), `False` (`"not_triggered"`), `None` (`"unknown_missing_stream" | "unknown_insufficient_coverage" | "unknown_stale" | "unknown_gapped" | "unknown_insufficient_channels" | "unavailable_pending_spec"`). Missing/stale/gapped inputs NEVER collapse to `False`.
  - All candidate outputs carry `derived_only = True`, never mutate `samples.ndjson` or operator markers, and **never** emit `"good_contact"` or `headband_on`.
  - [backend/visualization/sync_anchors.py](../../../backend/visualization/sync_anchors.py) (`POST /api/visualization/captures/{id}/sync-candidates`, whole-capture global median, `confirmed: Literal[False]`, `linked_playback_offset`) remains **100% untouched**.

#### A. `blink_candidate_v1` (Causal Frontal EOG Pulse Candidate)
- **Required inputs:** Primary `AF7` and `AF8` (`256 Hz` nominal, contiguous non-gapped 512-sample window, 64-sample hop). If either `AF7` or `AF8` is missing/non-finite → `triggered = None, status = "unknown_insufficient_channels"`; if window is gapped → `triggered = None, status = "unknown_gapped"`.
- **Exact formula:**
  1. $x[n] = (\text{AF7}[n] + \text{AF8}[n]) / 2$ for $n \in \{0, \dots, 511\}$.
  2. Causal window baseline $b = \text{median}(x)$; centered deviation $d[n] = x[n] - b$.
  3. Peak index $n^* = \arg\max_n |d[n]|$, peak amplitude $A = |d[n^*]|$, peak polarity $s = +1$ if $d[n^*] \ge 0$ else $-1$.
  4. **Full-Width at Half-Maximum (`FWHM` in seconds):** Starting at $n^*$, expand left ($l$) and right ($r$) over **contiguous** samples while $s \cdot d[i] \ge 0.5 A$; `fwhm_samples = r - l + 1`, `FWHM = fwhm_samples / 256.0`.
  5. **Bilateral agreement check:** `bilateral_ok = ((abs(AF7[n*] - median(AF7)) >= 50.0 and abs(AF8[n*] - median(AF8)) >= 50.0 and sign(AF7[n*] - median(AF7)) == sign(AF8[n*] - median(AF8))) or pearson_corr(AF7, AF8) >= 0.5)`. (When `std(AF7) == 0` or `std(AF8) == 0`, `pearson_corr` is treated as `0.0`.)
  6. **Trigger rule:** `triggered = True` iff `A >= 75.0 µV` AND `0.05 <= FWHM <= 0.60 s` AND `bilateral_ok` AND `(t_end - last_blink_triggered_t_end) >= 0.25 s` (refractory).
- **Numerical proving examples:**
  - *Positive:* Symmetric Gaussian blink pulse on `AF7` & `AF8` peaking at `+150 µV` with $\sigma = 0.060\text{ s}$ (`FWHM ≈ 0.141 s`), baseline `0 µV` → `A = 150.0 >= 75.0`, `FWHM = 0.141 in [0.05, 0.60]`, `bilateral_ok = True` (`150 >= 50` same sign) → `triggered = True`.
  - *Negative 1 (quiet alpha):* `20 µV` `10 Hz` sine on `AF7/AF8` → `A = 20.0 < 75.0` → `triggered = False`.
  - *Negative 2 (single-sample spike):* `200 µV` 1-sample (`3.9 ms`) glitch → `FWHM = 1 / 256 = 0.0039 s < 0.05 s` → `triggered = False`.
  - *Negative 3 (unilateral electrode pop):* `+150 µV` pulse on `AF7` only, `0 µV` on `AF8` → `|AF8 - med| = 0 < 50`, `pearson_corr = 0.0 < 0.5` → `bilateral_ok = False` → `triggered = False`.

#### B. `jaw_clench_candidate_v1` (High-Frequency Muscle / EMG Proxy)
- **Required inputs:** `>= 2` valid non-flat primary channels (`256 Hz`, 512/64 Welch PSD from `spectral_bands_v2`). `< 2` valid channels → `triggered = None` (`"unknown_insufficient_channels"` or `"unknown_gapped"`).
- **Exact formula:**
  1. $P_{\text{emg}, c} = \int_{[30.0, 100.0] \setminus ([48.0, 52.0] \cup [58.0, 62.0])} \text{PSD}_c(f)\,df$ (notch-excluded 50/60 Hz mains mask).
  2. $P_{\text{ref}, c} = \int_{4.0}^{30.0} \text{PSD}_c(f)\,df$.
  3. Channel $c$ is EMG-active iff $P_{\text{emg}, c} \ge 25.0\ \mu\text{V}^2$ AND $P_{\text{emg}, c} / \max(P_{\text{ref}, c}, 10^{-12}) \ge 1.5$.
  4. **Trigger rule:** `triggered = True` iff `count(EMG-active channels) >= 2` AND `(t_end - last_jaw_triggered_t_end) >= 0.50 s` (refractory).
- **Numerical proving examples:**
  - *Positive:* `10 µV` RMS broadband burst in `40–85 Hz` (`P_emg ≈ 100 µV²`) on `TP9` and `TP10` over `2 µV` RMS `4–30 Hz` background (`P_ref ≈ 4 µV²`, ratio `25.0 >= 1.5`) → `triggered = True`.
  - *Negative (60 Hz mains hum):* `20 µV` RMS pure `60 Hz` sine (`400 µV²` inside `[58, 62] Hz`, excluded by mask) → `P_emg ≈ 0 < 25.0` → `triggered = False`.

#### C. `head_motion_candidate_v1` (6-Axis IMU Motion Candidate)
- **Required inputs:** Causally aligned IMU samples (`ACC_X/Y/Z` in `g`, `GYRO_X/Y/Z` in `deg/s`) passing ALL 4 checks in §2.2 (`sample_count >= 52`, `span >= 0.80 s`, `staleness <= 0.50 s`, no IMU gap/drop). Otherwise `triggered = None` with explicit reason (`"unknown_missing_stream" | "unknown_insufficient_coverage" | "unknown_stale" | "unknown_gapped"`).
- **Exact formula:**
  1. Gravity-invariant accel magnitude $a_k = \sqrt{\text{ACC}_{X,k}^2 + \text{ACC}_{Y,k}^2 + \text{ACC}_{Z,k}^2}$; `acc_dev_peak_g = max_k |a_k - median(a)|`.
  2. Gyro magnitude $\omega_k = \sqrt{\text{GYRO}_{X,k}^2 + \text{GYRO}_{Y,k}^2 + \text{GYRO}_{Z,k}^2}$; `gyro_peak_dps = max_k omega_k`.
  3. **Trigger rule:** `triggered = True` iff (`acc_dev_peak_g >= 0.15 g` OR `gyro_peak_dps >= 20.0 deg/s`) AND `(t_end - last_motion_triggered_t_end) >= 0.25 s` (refractory).
- **Numerical proving examples:**
  - *Positive:* Head nod/turn peaking at `1.30 g` (`acc_dev_peak_g = 0.30 g >= 0.15`) or `35.0 deg/s` (`>= 20.0`) → `triggered = True`.
  - *Negative (static tilt):* Stationary tilted head `[0.500, 0.0, 0.866] g`, `gyro = [0, 0, 0]` → `a_k = 1.000 g` constant, `acc_dev_peak_g = 0.0 < 0.15`, `gyro_peak_dps = 0.0 < 20.0` → `triggered = False`.

#### D. `contact_quality_candidate_v1` (`N14`-Gated Signal-Quality Evidence)
- **Inputs per primary channel (`TP9`, `AF7`, `AF8`, `TP10`):** 512-sample EEG window (`256 Hz`, `spectral_bands_v2` PSD) + window artifact triggers (`blink`, `jaw_clench`, `head_motion`) + optional Stage 3B `drl_ref` summary (ONLY when `DrlRefEvent.status == "decoded_unvalidated"` and causally aligned per §2.2).
- **Exact per-channel sub-metrics:**
  1. `is_flat: bool = (float(np.std(x, ddof=0)) < 0.5)` (`µV`).
  2. `railing_fraction: float | None`: under `transport == "openmuse"` (14-bit `0..1450 µV` uncentered span), fraction of samples in the 512-sample window satisfying `x <= 14.5` OR `x >= 1435.5` (`<= 1%` / `>= 99%` of span); `None` when `transport != "openmuse"`.
  3. `mains_ratio: float | None`: `(P_{48..52} + P_{58..62}) / P_{0.5..100}` integrated via `np.trapezoid` from `spectral_bands_v2` PSD when $P_{0.5..100} > 10^{-12}\ \mu\text{V}^2$; `None` otherwise.
  4. `broadband_std_uv: float`: $\sqrt{\max(P_{0.5..45}, 0.0)}$ where $P_{0.5..45} = \int_{0.5}^{45.0} \text{PSD}(f)\,df$.
- **Exact 6-step ordered status precedence (`ChannelContactCandidate.status`):**
  1. `"unknown_no_data"` — channel has `< 512` samples or no observation yet.
  2. `"stale"` — `freshness == "stale"` (`> 2.0 s` since last EEG).
  3. `"gapped"` — window hit a physical discontinuity or `pending_eeg_drop_gap`.
  4. `"unverified_candidate_poor"` — ANY of:
     - `is_flat is True`
     - `railing_fraction is not None and railing_fraction >= 0.05`
     - `mains_ratio is not None and mains_ratio >= 0.60`
     - `broadband_std_uv >= 150.0`
  5. `"unverified_candidate_artifact_confounded"` — none of (1)–(4) hold, AND ANY of `blink.triggered is True`, `jaw_clench.triggered is True`, or `head_motion.triggered is True` in this window.
  6. `"unverified_candidate_nominal_signal"` — none of (1)–(5) hold.
- **Mandatory honesty fields:** `n14_validated: Literal[False] = False` and `claim_label: Literal["signal_quality_unverified_n14_pending"]`. **Never** emits `"good_contact"`, `IS_GOOD`, `HSI_PRECISION`, or `headband_on`.
- **Numerical proving examples:**
  - *Flat:* constant `700.0 µV` → `is_flat = True` → `"unverified_candidate_poor"`.
  - *Railing:* `51` of `512` samples (`0.0996 >= 0.05`) at `0.0 µV` or `1450.0 µV` → `"unverified_candidate_poor"`.
  - *High mains:* `20 µV` RMS `60 Hz` sine over `1 µV` RMS `10 Hz` → `mains_ratio ≈ 400 / 401 ≈ 0.997 >= 0.60` → `"unverified_candidate_poor"` (beats `"artifact_confounded"`!).
  - *Broadband noise:* `200 µV` RMS white noise in `0.5–45 Hz` → `broadband_std_uv ≈ 200.0 >= 150.0` → `"unverified_candidate_poor"`.
  - *Artifact-confounded:* clean `10 µV` `10 Hz` background (`mains_ratio < 0.60`, `broadband_std_uv < 150.0`) with `blink.triggered == True` or `head_motion.triggered == True` → `"unverified_candidate_artifact_confounded"`.
  - *Nominal:* `10 µV` `10 Hz` alpha, zero railing, `mains_ratio < 0.60`, no artifact triggers → `"unverified_candidate_nominal_signal"` with `n14_validated = False`.

### 2.4 `F06` Proving Cases (Planned for Post-Approval Implementation)

- Synthetic labeled cases matching the exact numerical examples above: bilateral blink (`True`), quiet alpha (`False`), `3.9 ms` spike (`False`), unilateral pop (`False`), jaw clench (`True`), `60 Hz` mains hum (`False`), IMU jolt/turn (`True`), static IMU tilt (`False`), flat/railing (`>= 0.05`)/mains (`>= 0.60`)/broadband (`>= 150.0`) poor contact (`"unverified_candidate_poor"`), artifact-confounded window (`"unverified_candidate_artifact_confounded"`), and nominal (`"unverified_candidate_nominal_signal"` with `n14_validated=False`).
- EEG-only stream (no IMU/0x53): EEG bands valid while `head_motion` = `"unknown_missing_stream"` (`None`).
- Normal mixed-rate stream (`256 Hz` EEG + `52 Hz` IMU): live and offline `head_motion` / `blink` / `jaw_clench` / `contact` agree identically.
- Delayed IMU arriving at `t_end + 0.05 s`: excluded identically by both live and offline causal window `[t_start - 0.10, t_end]` (zero future lookahead divergence).
- Shared-timestamp 52-sample IMU burst (`span = 0.0 s < 0.80 s`): rejected as `"unknown_insufficient_coverage"` (`None`), never treated as valid 1 s coverage.
- Missing/Stage 3A `0x53` (`"unavailable_pending_spec"`), out-of-order arrival (tie-ordered deterministically), `imu_queue` drop (`"unknown_gapped"` recovering cleanly after `1.0 s` valid IMU), disconnect/reset, and zero open browser / Visualization Workspace.
- Existing [backend/visualization/sync_anchors.py](../../../backend/visualization/sync_anchors.py) and operator markers/raw samples remain untouched.

---

## 3. Implementation Contract Addendum (`F08` Cycle 006 Reconciliation)

This addendum records implemented numerical and concurrency invariants without weakening Cycle 004 acceptance criteria:

1. **Numerical Saturation Constants & Exception Accounting (`F11`):**
   - `backend/analysis/bands_v2.py` binds sigmoid exponent clamping to `EXP_ARG_CLAMP = 34.0` and open-interval probability clamping to `SCORE_EPS = 1e-12` (clamping `session_score` strictly inside `[SCORE_EPS, 1.0 - SCORE_EPS]` within `(0.0, 1.0)`), preventing `OverflowError` and exact `0.0`/`1.0` saturation under near-constant/outlier baselines.
   - `LiveTelemetryAnalytics._worker_loop` catches unexpected processing exceptions inside `worker_error_count` rather than terminating silently.
2. **Causal Auxiliary Alignment & Per-Run Closing-Scope Preservation (`F12`, `F13`):**
   - Each scope buffers incoming IMU samples in `pending_imu` and advances only through `(eeg.obs_sec, eeg.sequence)` immediately prior to `_step_eeg`, guaranteeing strict causal equivalence with offline replay.
   - `LiveTelemetryAnalytics` isolates state in per-run `_RunContext` entries (`MAX_CLOSING_RUNS = 4`, `MAX_ENDED_RUN_IDS = 64`, `shutdown_incomplete_count`), prioritizes draining closing runs (including active/closing `capture_aligned` scopes) across rapid `run A ended -> run B start` transitions, and guards `AcquisitionService._latest_derived_snapshot` against publishing prior-run snapshots into a newer active run.
