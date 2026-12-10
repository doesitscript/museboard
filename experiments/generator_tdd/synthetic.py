"""Synthetic input bridge for the signal_generator.py teaching exercise.

First-party adaptation of the input-building pattern in
backend/tests/visualization/test_delta_and_sync.py; calls the learner's generator,
not that test module. See README.md for units, sampling and removal boundaries.
"""

# TODO N18: These invented signals do not validate real timing, units or contact.

from datetime import UTC, datetime
from pathlib import Path

from backend.acquisition.protocol import EegEvent
from backend.capture.manager import CaptureManager
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.tests.support import signal_generator


def make_triangle_rows() -> list[SampleRow]:
    """Build two seconds with a 40 ms pulse starting at 980 ms, peaking at 1 s.

    The caller controls signal_generator.fn_data for a quiet baseline. Keep placement
    explicit: random insertion and CSV output are separate later exercises.
    """
    data = signal_generator.eval_data_fn(2000)
    pulse = signal_generator.eval_spike_fn(40, 250.0)
    data.update({980 + offset: value for offset, value in pulse.items()})

    rows: list[SampleRow] = []
    for sequence in range(512):
        seconds = sequence / 256
        # Sample the invented 1 kHz function at the nearest millisecond on the
        # project's nominal 256 Hz grid. This is not a real-EEG resampler.
        time_ms = round(seconds * 1000)
        rows.append(
            SampleRow(
                elapsed_seconds=seconds,
                event=EegEvent(
                    schema_version=1,
                    sdk_version="synthetic-generator-tdd",
                    type="eeg",
                    sequence=sequence,
                    timestamp_us=round(seconds * 1_000_000),
                    timestamp_source="sample-relative",
                    channels=["AF7"],
                    # signal_generator.py documents mV; the reference detector uses uV.
                    # Preserve that declared meaning rather than relabeling 250.
                    values=[data[time_ms] * 1000],
                ),
            )
        )
    return rows


def save_stopped_capture(
    root: Path, rows: list[SampleRow]
) -> tuple[CaptureManager, Capture]:
    """Save only invented rows and metadata below the test's temporary root.

    Adapts backend/tests/analysis/conftest.py's canonical-file fixture pattern;
    does not start a service, writer thread or hardware session.
    """
    captures = CaptureManager(root / "metadata.sqlite", root / "recordings")
    now = datetime.now(UTC)
    capture = Capture(
        id="a" * 32,
        run_id="synthetic-generator-tdd",
        sdk_version="synthetic-generator-tdd",
        transport="fixture",
        transport_version="1",
        source_hash="synthetic-generator-tdd",
        started_at=now,
        ended_at=now,
        status="stopped",
        sample_count=len(rows),
        elapsed_seconds=len(rows) / 256,
    )
    captures.store.save(capture)
    folder = captures.root / capture.id
    folder.mkdir(parents=True)
    (folder / "samples.ndjson").write_text(
        "".join(row.model_dump_json() + "\n" for row in rows), encoding="utf-8"
    )
    return captures, capture
