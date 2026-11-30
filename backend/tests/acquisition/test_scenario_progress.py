import argparse
import json

import pytest

from backend.acquisition.protocol import EventDecoder, ProtocolError
from backend.validation.n10 import ObservationFailure, Progress, local_url


def frame(sequence, *, timestamp=1, channels=None):
    return json.dumps(
        dict(
            schema_version=1,
            sdk_version="8.0.5",
            transport="openmuse",
            sequence=sequence,
            type="eeg",
            timestamp_us=timestamp,
            channels=channels or ["TP9", "AF7", "AF8", "TP10"],
            values=[1, 2, 3, 4],
        )
    )


def test_scenario_tracks_progress_without_retaining_signal_values():
    progress = Progress(EventDecoder("8.0.5", "openmuse"))
    progress.observe(frame(0), 1)
    progress.observe(frame(1, timestamp=2).encode(), 3)
    assert progress.samples == 2
    assert progress.max_gap_seconds == 2
    assert not hasattr(progress, "values")


def test_scenario_explains_radio_loss_and_keeps_counts_without_echoing_payloads():
    progress = Progress(EventDecoder("8.0.5", "openmuse"))
    progress.observe(frame(0), 1)
    error = dict(
        schema_version=1,
        sdk_version="8.0.5",
        transport="openmuse",
        sequence=1,
        type="error",
        message="OpenMuse Bluetooth connection was lost.",
    )
    with pytest.raises(ObservationFailure, match="Bluetooth connection lost") as caught:
        progress.observe(json.dumps(error), 2)
    assert caught.value.samples == 1


@pytest.mark.parametrize(
    "change",
    [dict(timestamp=1), dict(timestamp=2, channels=["AF7", "TP9", "AF8", "TP10"])],
)
def test_scenario_rejects_clock_regression_and_changed_channel_mapping(change):
    progress = Progress(EventDecoder("8.0.5", "openmuse"))
    progress.observe(frame(0), 1)
    with pytest.raises(ProtocolError, match="mapping or timestamp"):
        progress.observe(frame(1, **change), 2)


@pytest.mark.parametrize(
    "url",
    [
        "https://127.0.0.1",
        "http://example.com",
        "http://user:pass@localhost",
        "http://localhost/path",
    ],
)
def test_scenarios_reject_remote_urls_and_embedded_credentials(url):
    with pytest.raises(argparse.ArgumentTypeError):
        local_url(url)
