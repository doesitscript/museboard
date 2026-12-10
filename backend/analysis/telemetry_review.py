"""Immutable, private offline DOE-89 telemetry review report service.

Capability: DOE-89 Phase 4 open analytics (`DERIVED-ANALYTICS-CONTRACT.md` §1.4).
Computes versioned `spectral_bands_v2@1.0.0`, `session_score_v1@1.0.0`, and
`detectors_v1@1.0.0` over `samples.ndjson` + optional `imu.ndjson`/`drl_ref.ndjson`/
`discontinuities.ndjson`, and atomically publishes `analysis/telemetry_<sha256>.json`
without touching legacy v1 `/reviews` (`backend/analysis/review.py`).
"""

from __future__ import annotations

import json
import os
import re
from contextlib import suppress
from dataclasses import dataclass
from datetime import UTC, datetime
from hashlib import sha256
from pathlib import Path
from typing import Literal
from uuid import uuid4

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, ValidationError

from backend.acquisition.protocol import (
    BAND_KEYS,
    PRIMARY_EEG_CHANNELS,
    ArtifactCandidateState,
    BandKey,
    ChannelContactCandidate,
    DerivedAnalyticsSnapshot,
)
from backend.analysis.bands_v2 import (
    SCORE_ENGINE_VERSION,
    SPECTRAL_ENGINE_VERSION,
    BaselineMode,
    EvaluatedWindowBands,
    StreamingBandsEngine,
    WindowEegInput,
)
from backend.analysis.detectors_v1 import (
    DETECTORS_ENGINE_VERSION,
    AlignedDrlRefSample,
    AlignedImuSample,
    DetectorsV1Engine,
    ImuWindowInput,
    evaluate_drl_ref_state,
    select_causal_imu_samples,
)
from backend.analysis.models import MAX_SELECTED_SAMPLES, Digest
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture, CaptureError, Marker
from backend.capture.samples import SampleRow
from backend.capture.storage_guard import (
    ensure_no_symlink_in_subtree,
    validate_private_output_path,
    validate_private_storage_root,
)
from backend.capture.telemetry_readers import MAX_TELEMETRY_LINE_BYTES

CAPTURE_ID = re.compile(r"[0-9a-f]{32}")
REPORT_ID = re.compile(r"[0-9a-f]{64}")
TELEMETRY_FILENAME = re.compile(r"telemetry_([0-9a-f]{64})")
MAX_WINDOWS_V2 = 15_618
MAX_TELEMETRY_REPORT_BYTES = 16 * 1024 * 1024

RangeBaselinePolicy = Literal["capture_causal", "range_local"]


class TelemetryReviewRequest(BaseModel):
    """Parameters selecting range scope and session-score baseline policy."""

    model_config = ConfigDict(extra="forbid")
    range_id: str | None = Field(default=None, min_length=1, max_length=100)
    baseline_mode: BaselineMode = "causal_rolling"
    range_baseline_policy: RangeBaselinePolicy = "capture_causal"


class TelemetryReviewIndex(BaseModel):
    """Lightweight summary returned when listing saved v2 telemetry reviews."""

    model_config = ConfigDict(frozen=True, extra="forbid")
    id: Digest
    capture_id: str
    range_id: str | None
    created_at: AwareDatetime
    labels: tuple[str, ...]
    sample_count: int = Field(ge=0, le=MAX_SELECTED_SAMPLES)
    algorithm_version: Literal["telemetry_analytics_v1"] = "telemetry_analytics_v1"
    baseline_mode: BaselineMode
    range_baseline_policy: RangeBaselinePolicy
    window_count: int = Field(ge=0, le=MAX_WINDOWS_V2)


class TelemetryReview(TelemetryReviewIndex):
    """Immutable full offline derived telemetry report."""

    schema_version: Literal[1] = 1
    spectral_engine: Literal["spectral_bands_v2@1.0.0"] = SPECTRAL_ENGINE_VERSION
    score_engine: Literal["session_score_v1@1.0.0"] = SCORE_ENGINE_VERSION
    detectors_engine: Literal["detectors_v1@1.0.0"] = DETECTORS_ENGINE_VERSION
    capture_status: Literal["stopped", "failed", "interrupted"]
    window_selection_rule: Literal["full_support_within_range", "full_capture"]
    pre_range_context_used: bool
    elapsed_origin: Literal["capture_start", "range_start"]
    baseline_origin: Literal["capture_start", "range_start"]
    source_sha256s: dict[str, Digest]
    partial_tails: dict[str, bool]
    markers: tuple[Marker, ...]
    warnings: tuple[str, ...]
    windows: tuple[DerivedAnalyticsSnapshot, ...] = Field(max_length=MAX_WINDOWS_V2)
    summary_bands: dict[str, dict[BandKey, float | None]]
    artifact_summary: dict[str, dict[str, int]]
    contact_summary: dict[str, dict[str, object]]

    def index(self) -> TelemetryReviewIndex:
        return TelemetryReviewIndex(
            id=self.id,
            capture_id=self.capture_id,
            range_id=self.range_id,
            created_at=self.created_at,
            labels=self.labels,
            sample_count=self.sample_count,
            algorithm_version=self.algorithm_version,
            baseline_mode=self.baseline_mode,
            range_baseline_policy=self.range_baseline_policy,
            window_count=len(self.windows),
        )


def _file_identity(info: os.stat_result) -> tuple[int, ...]:
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns


def _capture_folder(captures: CaptureManager, capture_id: str) -> Path:
    validate_private_storage_root(captures.root, captures.project_root)
    if not CAPTURE_ID.fullmatch(capture_id):
        raise CaptureError("Invalid recording path.")
    folder = captures.root / capture_id
    validate_private_storage_root(captures.root, captures.project_root)
    ensure_no_symlink_in_subtree(captures.root, folder)
    return folder


def _analysis_folder(captures: CaptureManager, folder: Path) -> Path:
    analysis = folder / "analysis"
    ensure_no_symlink_in_subtree(captures.root, analysis)
    if analysis.exists() and not analysis.is_dir():
        raise CaptureError("Invalid analysis path.")
    return analysis


def _report_id(report: TelemetryReview, *, from_saved: bool = False) -> str:
    content = report.model_dump_json(
        exclude={"id", "created_at"}, exclude_unset=from_saved
    )
    return sha256(content.encode("utf-8")).hexdigest()


def _range_selection(
    capture: Capture, markers: list[Marker], range_id: str | None
) -> tuple[float, float, tuple[Marker, ...]]:
    if range_id is None:
        return 0.0, capture.elapsed_seconds, tuple(markers)
    pair = {marker.kind: marker for marker in markers if marker.range_id == range_id}
    if "range_start" not in pair or "range_end" not in pair:
        raise CaptureError("A completed range is required for review.")
    start, end = pair["range_start"].at_seconds, pair["range_end"].at_seconds
    if not 0 <= start <= end <= capture.elapsed_seconds:
        raise CaptureError("Invalid recording range boundaries.")
    return (
        start,
        end,
        tuple(marker for marker in markers if start <= marker.at_seconds <= end),
    )


def _read_optional_aux_stream(
    captures: CaptureManager,
    path: Path,
    capture: Capture,
    max_elapsed: float,
) -> tuple[list[dict[str, object]], Digest | None, bool]:
    if not path.exists():
        return [], None, False
    ensure_no_symlink_in_subtree(captures.root, path)
    if not path.is_file():
        raise CaptureError("Telemetry file is unavailable.")
    allow_partial = capture.status in {"failed", "interrupted"}
    digest = sha256()
    partial_tail = False
    rows: list[dict[str, object]] = []
    with path.open("rb") as source:
        original = os.fstat(source.fileno())
        while line := source.readline(MAX_TELEMETRY_LINE_BYTES):
            digest.update(line)
            if (
                allow_partial
                and not line.endswith(b"\n")
                and source.tell() == original.st_size
            ):
                partial_tail = True
                break
            if not line.endswith(b"\n"):
                raise CaptureError("Recording has an incomplete telemetry row.")
            try:
                parsed = json.loads(line.decode("utf-8"))
            except (UnicodeDecodeError, ValueError) as error:
                raise CaptureError("Recording has an invalid telemetry row.") from error
            elapsed = float(parsed["elapsed_seconds"])
            if elapsed <= max_elapsed:
                rows.append(parsed)
        if _file_identity(original) != _file_identity(path.stat()) or path.is_symlink():
            raise CaptureError("Telemetry source file changed during review.")
    return rows, digest.hexdigest(), partial_tail


def _extract_imu_list(raw_rows: list[dict[str, object]]) -> list[AlignedImuSample]:
    samples: list[AlignedImuSample] = []
    for row in raw_rows:
        evt = row.get("event")
        if not isinstance(evt, dict):
            continue
        vals = evt.get("values")
        if not isinstance(vals, list) or len(vals) != 6:  # noqa: PLR2004
            continue
        raw_meta = evt.get("packet_meta")
        meta = raw_meta if isinstance(raw_meta, dict) else {}
        samples.append(
            AlignedImuSample(
                elapsed_sec=float(row["elapsed_seconds"]),  # type: ignore[arg-type]
                sequence=int(evt.get("sequence", 0)),
                sample_in_subpkt=int(meta.get("sample_in_subpkt", 0)),
                acc_x=float(vals[0]),
                acc_y=float(vals[1]),
                acc_z=float(vals[2]),
                gyro_x=float(vals[3]),
                gyro_y=float(vals[4]),
                gyro_z=float(vals[5]),
                discontinuity=str(meta.get("physical_discontinuity_before", "none")),
            )
        )
    samples.sort(key=lambda s: (s.elapsed_sec, s.sequence, s.sample_in_subpkt))
    return samples


def _extract_drl_list(raw_rows: list[dict[str, object]]) -> list[AlignedDrlRefSample]:
    samples: list[AlignedDrlRefSample] = []
    for row in raw_rows:
        evt = row.get("event")
        if not isinstance(evt, dict):
            continue
        raw_meta = evt.get("packet_meta")
        meta = raw_meta if isinstance(raw_meta, dict) else {}
        samples.append(
            AlignedDrlRefSample(
                elapsed_sec=float(row["elapsed_seconds"]),  # type: ignore[arg-type]
                sequence=int(evt.get("sequence", 0)),
                sample_in_subpkt=int(meta.get("sample_in_subpkt", 0)),
                status=str(evt.get("status", "undecoded_pending_spec")),
                values=tuple(float(v) for v in evt.get("values", [])),
            )
        )
    return samples


def _parse_sample_line(line: bytes, last_elapsed: float) -> SampleRow:
    if not line.endswith(b"\n"):
        raise CaptureError("Recording has an incomplete sample row.")
    try:
        row = SampleRow.model_validate_json(line)
    except ValidationError as error:
        raise CaptureError("Recording has an invalid sample row.") from error
    if row.elapsed_seconds < last_elapsed:
        raise CaptureError("Recording sample elapsed times are out of order.")
    return row


def _read_samples_and_verify(
    captures: CaptureManager,
    path: Path,
    capture: Capture,
    max_elapsed: float,
) -> tuple[list[SampleRow], Digest, bool]:
    ensure_no_symlink_in_subtree(captures.root, path)
    if not path.is_file():
        raise CaptureError("Recording sample file is unavailable.")
    allow_partial = capture.status in {"failed", "interrupted"}
    digest = sha256()
    selected: list[SampleRow] = []
    source_size = 0
    last_elapsed = 0.0
    partial_tail = False
    with path.open("rb") as source:
        original = os.fstat(source.fileno())
        while line := source.readline(MAX_TELEMETRY_LINE_BYTES):
            digest.update(line)
            if (
                allow_partial
                and not line.endswith(b"\n")
                and source.tell() == original.st_size
            ):
                partial_tail = True
                break
            row = _parse_sample_line(line, last_elapsed)
            last_elapsed = row.elapsed_seconds
            source_size += 1
            if row.elapsed_seconds <= max_elapsed:
                if len(selected) >= MAX_SELECTED_SAMPLES:
                    raise CaptureError(
                        f"Telemetry review limited to {MAX_SELECTED_SAMPLES:,} samples."
                    )
                selected.append(row)
        if _file_identity(original) != _file_identity(path.stat()) or path.is_symlink():
            raise CaptureError("Recording sample file changed during review.")
    if source_size != capture.sample_count:
        raise CaptureError(
            "Recording sample count differs from saved capture metadata."
        )
    return selected, digest.hexdigest(), partial_tail


@dataclass(frozen=True)
class _ReplaySpec:
    capture: Capture
    sample_rows: list[SampleRow]
    imu_samples: list[AlignedImuSample]
    drl_samples: list[AlignedDrlRefSample]
    start: float
    end: float
    range_id: str | None
    baseline_mode: BaselineMode
    range_policy: RangeBaselinePolicy


def _replay_offline_windows(
    spec: _ReplaySpec,
) -> tuple[list[DerivedAnalyticsSnapshot], ArtifactCandidateState]:
    use_range_local = spec.range_id is not None and spec.range_policy == "range_local"
    shift = spec.start if use_range_local else 0.0
    origin_label: Literal["capture_start", "range_start"] = (
        "range_start" if use_range_local else "capture_start"
    )
    engine = StreamingBandsEngine(baseline_mode=spec.baseline_mode)
    detectors = DetectorsV1Engine(transport=spec.capture.transport or "openmuse")
    windows: list[DerivedAnalyticsSnapshot] = []
    imu_idx = 0
    imu_seen = False
    last_imu_el: float | None = None
    imu_history: list[AlignedImuSample] = []

    for row in spec.sample_rows:
        if use_range_local and row.elapsed_seconds < spec.start:
            continue
        rel_elapsed = max(0.0, row.elapsed_seconds - shift)
        seq = row.event.sequence
        while imu_idx < len(spec.imu_samples):
            cand = spec.imu_samples[imu_idx]
            if (cand.elapsed_sec, cand.sequence) > (row.elapsed_seconds, seq):
                break
            imu_idx += 1
            if use_range_local and cand.elapsed_sec < spec.start:
                continue
            shifted_imu = AlignedImuSample(
                elapsed_sec=max(0.0, cand.elapsed_sec - shift),
                sequence=cand.sequence,
                sample_in_subpkt=cand.sample_in_subpkt,
                acc_x=cand.acc_x,
                acc_y=cand.acc_y,
                acc_z=cand.acc_z,
                gyro_x=cand.gyro_x,
                gyro_y=cand.gyro_y,
                gyro_z=cand.gyro_z,
                discontinuity=cand.discontinuity,
            )
            imu_history.append(shifted_imu)
            imu_seen = True
            last_imu_el = shifted_imu.elapsed_sec

        meta = row.event.packet_meta
        win = engine.push_sample(
            WindowEegInput(
                elapsed_sec=rel_elapsed,
                sequence=seq,
                observed_monotonic_sec=row.elapsed_seconds,
                channels=tuple(row.event.channels),
                values=tuple(row.event.values),
                continuity_epoch=meta.continuity_epoch if meta else 0,
                discontinuity=(meta.physical_discontinuity_before if meta else "none"),
            )
        )
        if win is None:
            continue
        snap = _window_to_snapshot(
            capture=spec.capture,
            win=win,
            origin_label=origin_label,
            imu=ImuWindowInput(
                samples=imu_history,
                ever_seen=imu_seen,
                last_elapsed_sec=last_imu_el,
                gapped_in_window=False,
            ),
            detectors=detectors,
        )
        if spec.range_id is None or (
            win.window_start_elapsed_sec >= (spec.start - shift)
            and win.window_end_elapsed_sec <= (spec.end - shift)
        ):
            if len(windows) >= MAX_WINDOWS_V2:
                break
            windows.append(snap)

    drl_state = evaluate_drl_ref_state(spec.drl_samples, stage3b_enabled=False)
    return windows, drl_state


def _window_to_snapshot(
    *,
    capture: Capture,
    win: EvaluatedWindowBands,
    origin_label: Literal["capture_start", "range_start"],
    imu: ImuWindowInput,
    detectors: DetectorsV1Engine,
) -> DerivedAnalyticsSnapshot:
    aligned_imu = select_causal_imu_samples(
        imu.samples,
        win.window_start_elapsed_sec,
        win.window_end_elapsed_sec,
        win.window_end_sequence,
    )
    det = detectors.evaluate_window(
        win,
        imu=ImuWindowInput(
            samples=aligned_imu,
            ever_seen=imu.ever_seen,
            last_elapsed_sec=imu.last_elapsed_sec,
            gapped_in_window=imu.gapped_in_window,
        ),
    )
    artifacts: dict[
        Literal["blink", "jaw_clench", "head_motion"], ArtifactCandidateState
    ] = {
        "blink": det.artifacts["blink"],
        "jaw_clench": det.artifacts["jaw_clench"],
        "head_motion": det.artifacts["head_motion"],
    }
    return DerivedAnalyticsSnapshot(
        algorithm_versions={
            "spectral": SPECTRAL_ENGINE_VERSION,
            "score": SCORE_ENGINE_VERSION,
            "detectors": DETECTORS_ENGINE_VERSION,
        },
        run_id=capture.run_id,
        capture_id=capture.id,
        scope="range_offline" if origin_label == "range_start" else "capture_offline",
        window_index=win.window_index,
        window_start_elapsed_sec=win.window_start_elapsed_sec,
        window_end_elapsed_sec=win.window_end_elapsed_sec,
        window_center_elapsed_sec=win.window_center_elapsed_sec,
        elapsed_origin=origin_label,
        window_start_sequence=win.window_start_sequence,
        window_end_sequence=win.window_end_sequence,
        window_sample_count=win.window_sample_count,
        freshness="ended",
        baseline_mode="causal_rolling",
        baseline_origin=origin_label,
        baseline_windows_collected=win.baseline_windows_collected,
        spectral_status=win.spectral_status,
        channels=win.channels,
        mean_spectrum=win.mean_spectrum,
        artifacts=artifacts,
        contact=det.contact,
        discontinuity_summary=win.discontinuity_summary,
        analytics_drop_in_window=False,
        analytics_drop_count_total=0,
        validation_gates={
            "timing_units": "n13_unvalidated",
            "contact": "n14_unvalidated",
            "keepalive": "n17_open",
        },
    )


def _summarize_windows(
    windows: list[DerivedAnalyticsSnapshot], drl_state: ArtifactCandidateState
) -> tuple[
    dict[str, dict[BandKey, float | None]],
    dict[str, dict[str, int]],
    dict[str, dict[str, object]],
]:
    mean_bands: dict[str, dict[BandKey, float | None]] = {"mean": {}}
    valid_wins = [w for w in windows if w.mean_spectrum.absolute_uv2 is not None]
    for band in BAND_KEYS:
        vals = [
            w.mean_spectrum.absolute_uv2[band]
            for w in valid_wins
            if w.mean_spectrum.absolute_uv2 is not None
        ]
        mean_bands["mean"][band] = sum(vals) / len(vals) if vals else None
    artifact_counts: dict[str, dict[str, int]] = {}
    for name in ("blink", "jaw_clench", "head_motion"):
        counts: dict[str, int] = {}
        for w in windows:
            st = w.artifacts[name].status  # type: ignore[literal-required]
            counts[st] = counts.get(st, 0) + 1
        artifact_counts[name] = counts
    artifact_counts["drl_ref"] = {drl_state.status: 1}

    contact_summary: dict[str, dict[str, object]] = {}
    for ch in PRIMARY_EEG_CHANNELS:
        ch_counts: dict[str, int] = {}
        for w in windows:
            c_st: ChannelContactCandidate | None = w.contact.get(ch)
            if c_st is not None:
                ch_counts[c_st.status] = ch_counts.get(c_st.status, 0) + 1
        contact_summary[ch] = {"statuses": ch_counts, "n14_validated": False}
    return mean_bands, artifact_counts, contact_summary


def generate_telemetry_review(
    captures: CaptureManager,
    capture_id: str,
    body: TelemetryReviewRequest,
) -> TelemetryReview:
    """Generate and atomically persist an immutable v2 telemetry review report."""
    folder = _capture_folder(captures, capture_id)
    with captures.lock:
        capture = captures.store.get(capture_id)
        if capture is None:
            raise CaptureError("Recording is unknown.")
        writer = captures.writers.get(capture_id)
        if capture.status == "recording" or (
            writer is not None and not writer.done.is_set()
        ):
            raise CaptureError("Stop recording before creating a telemetry review.")
        markers = captures.store.markers(capture_id)

    start, end, selected_markers = _range_selection(capture, markers, body.range_id)
    sample_rows, samples_sha, samples_partial = _read_samples_and_verify(
        captures, folder / "samples.ndjson", capture, max_elapsed=end
    )
    imu_rows, imu_sha, imu_partial = _read_optional_aux_stream(
        captures, folder / "imu.ndjson", capture, max_elapsed=end
    )
    drl_rows, drl_sha, drl_partial = _read_optional_aux_stream(
        captures, folder / "drl_ref.ndjson", capture, max_elapsed=end
    )
    _, disc_sha, disc_partial = _read_optional_aux_stream(
        captures, folder / "discontinuities.ndjson", capture, max_elapsed=end
    )

    source_sha256s: dict[str, Digest] = {"samples": samples_sha}
    partial_tails: dict[str, bool] = {"samples": samples_partial}
    for name, sha, part in (
        ("imu", imu_sha, imu_partial),
        ("drl_ref", drl_sha, drl_partial),
        ("discontinuities", disc_sha, disc_partial),
    ):
        if sha is not None:
            source_sha256s[name] = sha
            partial_tails[name] = part

    imu_samples = _extract_imu_list(imu_rows)
    drl_samples = _extract_drl_list(drl_rows)
    windows, drl_state = _replay_offline_windows(
        _ReplaySpec(
            capture=capture,
            sample_rows=sample_rows,
            imu_samples=imu_samples,
            drl_samples=drl_samples,
            start=start,
            end=end,
            range_id=body.range_id,
            baseline_mode=body.baseline_mode,
            range_policy=body.range_baseline_policy,
        )
    )
    windows = [
        w.model_copy(update={"baseline_mode": body.baseline_mode}) for w in windows
    ]
    summary_bands, artifact_summary, contact_summary = _summarize_windows(
        windows, drl_state
    )
    use_range_local = (
        body.range_id is not None and body.range_baseline_policy == "range_local"
    )
    rule: Literal["full_support_within_range", "full_capture"] = (
        "full_support_within_range" if body.range_id is not None else "full_capture"
    )
    origin: Literal["capture_start", "range_start"] = (
        "range_start" if use_range_local else "capture_start"
    )
    warnings = _telemetry_warnings(capture, partial_tails)
    draft = TelemetryReview(
        id="0" * 64,
        capture_id=capture.id,
        range_id=body.range_id,
        created_at=datetime.now(UTC),
        capture_status=capture.status,  # type: ignore[arg-type]
        baseline_mode=body.baseline_mode,
        range_baseline_policy=body.range_baseline_policy,
        window_selection_rule=rule,
        pre_range_context_used=(body.range_id is not None and not use_range_local),
        elapsed_origin=origin,
        baseline_origin=origin,
        source_sha256s=source_sha256s,
        partial_tails=partial_tails,
        sample_count=len(sample_rows),
        window_count=len(windows),
        labels=tuple(
            dict.fromkeys(
                label
                for marker in selected_markers
                for label in (marker.label, *marker.tags)
            )
        ),
        markers=selected_markers,
        warnings=warnings,
        windows=tuple(windows),
        summary_bands=summary_bands,
        artifact_summary=artifact_summary,
        contact_summary=contact_summary,
    )
    report = draft.model_copy(update={"id": _report_id(draft)})
    return _publish(captures, _analysis_folder(captures, folder), report)


def _telemetry_warnings(
    capture: Capture, partial_tails: dict[str, bool]
) -> tuple[str, ...]:
    warnings = [
        "256 Hz nominal; timing, units, and packet loss are unvalidated (N13).",
        "Electrode contact remains unvalidated until physical N14 trials.",
        "spectral_bands_v2 spans 0.5-100 Hz; 50/60 Hz mains remains possible.",
    ]
    if capture.status != "stopped":
        warnings.append("This recording ended with incomplete capture status.")
    if any(partial_tails.values()):
        warnings.append("Analysis omitted truncated final row(s) on incomplete files.")
    return tuple(warnings)


_MAX_TEMP_CREATE_ATTEMPTS = 8


def _make_publish_temp_path(folder: Path, report_id: str) -> Path:
    return folder / f".telemetry-review-{report_id}.{os.getpid()}.{uuid4().hex}.tmp"


def _publish(
    captures: CaptureManager, folder: Path, report: TelemetryReview
) -> TelemetryReview:
    payload = report.model_dump_json().encode("utf-8")
    if len(payload) > MAX_TELEMETRY_REPORT_BYTES:
        raise CaptureError("Telemetry review exceeds the offline size limit.")
    validate_private_storage_root(captures.root, captures.project_root)
    ensure_no_symlink_in_subtree(captures.root, folder)
    destination = folder / f"telemetry_{report.id}.json"
    validate_private_output_path(captures.root, destination, captures.project_root)
    if destination.exists():
        return _read_saved(captures, destination, report.capture_id, report.id)
    nofollow = getattr(os, "O_NOFOLLOW", 0)
    owned_temp: Path | None = None
    fd: int | None = None
    for _ in range(_MAX_TEMP_CREATE_ATTEMPTS):
        candidate = _make_publish_temp_path(folder, report.id)
        validate_private_output_path(captures.root, candidate, captures.project_root)
        folder.mkdir(mode=0o700, exist_ok=True)
        try:
            fd = os.open(
                candidate, os.O_WRONLY | os.O_CREAT | os.O_EXCL | nofollow, 0o600
            )
            owned_temp = candidate
            break
        except FileExistsError:
            continue
        except OSError as error:
            raise CaptureError(
                "Telemetry review storage could not be written."
            ) from error
    if owned_temp is None or fd is None:
        raise CaptureError("Telemetry review storage could not create temp file.")
    try:
        with os.fdopen(fd, "wb") as output:
            output.write(payload)
            output.flush()
            os.fsync(output.fileno())
        os.chmod(owned_temp, 0o600)
        try:
            os.link(owned_temp, destination)
        except FileExistsError:
            return _read_saved(captures, destination, report.capture_id, report.id)
    except OSError as error:
        raise CaptureError("Telemetry review storage could not be written.") from error
    finally:
        if owned_temp.exists() and not owned_temp.is_symlink():
            with suppress(OSError):
                owned_temp.unlink()
    return report


def _read_saved(
    captures: CaptureManager, path: Path, capture_id: str, report_id: str
) -> TelemetryReview:
    from backend.analysis.review import ReviewNotFound  # noqa: PLC0415

    ensure_no_symlink_in_subtree(captures.root, path)
    if path.exists() and not path.is_file():
        raise CaptureError("Invalid saved telemetry review path.")
    try:
        with path.open("rb") as source:
            content = source.read(MAX_TELEMETRY_REPORT_BYTES + 1)
        if len(content) > MAX_TELEMETRY_REPORT_BYTES:
            raise CaptureError("Saved telemetry review exceeds size limit.")
        report = TelemetryReview.model_validate_json(content)
    except FileNotFoundError:
        raise ReviewNotFound("Saved telemetry review was not found.") from None
    except (OSError, ValidationError):
        raise CaptureError(
            "Saved telemetry review is invalid or unavailable."
        ) from None
    if (
        report.capture_id != capture_id
        or report.id != report_id
        or report.id != _report_id(report, from_saved=True)
    ):
        raise CaptureError("Saved telemetry review has an invalid identifier.")
    return report


def get_telemetry_review(
    captures: CaptureManager, capture_id: str, report_id: str
) -> TelemetryReview:
    """Reopen an immutable v2 telemetry report without rereading raw signals."""
    if not REPORT_ID.fullmatch(report_id):
        raise CaptureError("Invalid telemetry review identifier.")
    folder = _capture_folder(captures, capture_id)
    if captures.store.get(capture_id) is None:
        raise CaptureError("Recording is unknown.")
    return _read_saved(
        captures,
        _analysis_folder(captures, folder) / f"telemetry_{report_id}.json",
        capture_id,
        report_id,
    )


def list_telemetry_reviews(
    captures: CaptureManager, capture_id: str
) -> list[TelemetryReviewIndex]:
    """List saved v2 telemetry reviews sorted newest first."""
    folder = _capture_folder(captures, capture_id)
    if captures.store.get(capture_id) is None:
        raise CaptureError("Recording is unknown.")
    analysis = _analysis_folder(captures, folder)
    if not analysis.exists():
        return []
    reports: list[TelemetryReviewIndex] = []
    for path in analysis.glob("telemetry_*.json"):
        match = TELEMETRY_FILENAME.fullmatch(path.stem)
        if match is None:
            continue
        reports.append(_read_saved(captures, path, capture_id, match.group(1)).index())
    return sorted(reports, key=lambda item: (item.created_at, item.id), reverse=True)
