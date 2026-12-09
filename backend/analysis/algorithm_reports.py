"""Private immutable storage for versioned stored-session algorithm reports."""

import os
import re
from contextlib import suppress
from datetime import UTC, datetime
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from backend.analysis.algorithms import AlgorithmRunResult
from backend.capture.manager import CaptureManager
from backend.capture.models import CaptureError

CAPTURE_ID = re.compile(r"[0-9a-f]{32}")
ALGORITHM_ID = re.compile(r"[a-z][a-z0-9_]{0,63}")
REPORT_ID = re.compile(r"[0-9a-f]{64}")
MAX_REPORT_BYTES = 16 * 1024 * 1024


class AlgorithmReportIndex(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    id: str
    capture_id: str
    algorithm_id: str
    algorithm_version: str
    created_at: AwareDatetime
    sample_count: int = Field(ge=0)


def _report_id(report: AlgorithmRunResult) -> str:
    content = report.model_dump_json(exclude={"id", "created_at"})
    return sha256(content.encode("utf-8")).hexdigest()


def _folder(captures: CaptureManager, capture_id: str, algorithm_id: str) -> Path:
    if not CAPTURE_ID.fullmatch(capture_id) or not ALGORITHM_ID.fullmatch(algorithm_id):
        raise CaptureError("Invalid analysis report path.")
    capture_folder = captures.root / capture_id
    analysis_folder = capture_folder / "analysis"
    algorithms_folder = analysis_folder / "algorithms"
    folder = algorithms_folder / algorithm_id
    if any(
        path.is_symlink()
        for path in (capture_folder, analysis_folder, algorithms_folder, folder)
    ):
        raise CaptureError("Invalid analysis report path.")
    if any(
        path.exists() and not path.is_dir()
        for path in (analysis_folder, algorithms_folder, folder)
    ):
        raise CaptureError("Invalid analysis report path.")
    return folder


def _read_report(path: Path, capture_id: str, algorithm_id: str) -> AlgorithmRunResult:
    if path.is_symlink() or (path.exists() and not path.is_file()):
        raise CaptureError("Invalid saved analysis report path.")
    try:
        with path.open("rb") as source:
            payload = source.read(MAX_REPORT_BYTES + 1)
        if len(payload) > MAX_REPORT_BYTES:
            raise CaptureError("Saved analysis report exceeds its size limit.")
        report = AlgorithmRunResult.model_validate_json(payload)
    except FileNotFoundError:
        raise CaptureError("Saved analysis report was not found.") from None
    except OSError:
        raise CaptureError("Saved analysis report could not be read.") from None
    except ValueError:
        raise CaptureError("Saved analysis report is invalid.") from None
    if (
        report.capture_id != capture_id
        or report.algorithm_id != algorithm_id
        or report.id != path.stem
        or report.id != _report_id(report)
    ):
        raise CaptureError("Saved analysis report has an invalid content identifier.")
    return report


def publish_report(
    captures: CaptureManager, report: AlgorithmRunResult
) -> AlgorithmRunResult:
    """Atomically publish a complete immutable report or reuse the same result."""
    if report.id != _report_id(report):
        raise CaptureError("Analysis report has an invalid content identifier.")
    folder = _folder(captures, report.capture_id, report.algorithm_id)
    payload = report.model_dump_json().encode("utf-8")
    if len(payload) > MAX_REPORT_BYTES:
        raise CaptureError("Analysis report exceeds its storage size limit.")
    destination = folder / f"{report.id}.json"
    temporary: Path | None = None
    try:
        folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        folder = _folder(captures, report.capture_id, report.algorithm_id)
        destination = folder / f"{report.id}.json"
        with NamedTemporaryFile(
            dir=folder, prefix=".algorithm-", delete=False
        ) as output:
            temporary = Path(output.name)
            output.write(payload)
            output.flush()
            os.fsync(output.fileno())
        os.link(temporary, destination)
    except FileExistsError:
        return _read_report(destination, report.capture_id, report.algorithm_id)
    except OSError:
        raise CaptureError("Analysis report storage could not be written.") from None
    finally:
        if temporary is not None:
            with suppress(OSError):
                temporary.unlink()
    return report


def publish_run(
    captures: CaptureManager, result: AlgorithmRunResult
) -> AlgorithmRunResult:
    """Assign a content ID and persist a complete run result."""
    report = result.model_copy(
        update={"id": _report_id(result), "created_at": datetime.now(UTC)}
    )
    return publish_report(captures, report)


def list_reports(
    captures: CaptureManager, capture_id: str, algorithm_id: str
) -> list[AlgorithmReportIndex]:
    """List saved report metadata only; never return EEG or result payloads."""
    captures.get(capture_id)
    folder = _folder(captures, capture_id, algorithm_id)
    if not folder.exists():
        return []
    try:
        reports = [
            _read_report(path, capture_id, algorithm_id)
            for path in folder.glob("*.json")
            if REPORT_ID.fullmatch(path.stem)
        ]
    except OSError:
        raise CaptureError("Saved analysis reports could not be listed.") from None
    indexes = [
        AlgorithmReportIndex(
            id=report.id,
            capture_id=report.capture_id,
            algorithm_id=report.algorithm_id,
            algorithm_version=report.algorithm_version,
            created_at=report.created_at,
            sample_count=report.sample_count,
        )
        for report in reports
    ]
    return sorted(
        indexes,
        key=lambda item: (item.created_at, item.id),
        reverse=True,
    )


def get_report(
    captures: CaptureManager, capture_id: str, algorithm_id: str, report_id: str
) -> AlgorithmRunResult:
    if not REPORT_ID.fullmatch(report_id):
        raise CaptureError("Invalid analysis report identifier.")
    captures.get(capture_id)
    folder = _folder(captures, capture_id, algorithm_id)
    return _read_report(folder / f"{report_id}.json", capture_id, algorithm_id)
