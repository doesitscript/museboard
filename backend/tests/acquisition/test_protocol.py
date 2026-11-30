"""Native event contracts derived from the Mac sample's callbacks."""

import json

import pytest

from backend.acquisition.protocol import EventDecoder, ProtocolError


def packet(**changes: object) -> str:
    event = {
        "schema_version": 1,
        "sdk_version": "8.0.9",
        "sequence": 1,
        "type": "eeg",
        "timestamp_us": 123456,
        "channels": ["EEG1", "EEG2", "EEG3", "EEG4"],
        "values": [1.0, 2.0, 3.0, 4.0],
    }
    event.update(changes)
    return json.dumps(event)


def test_decodes_eeg_without_changing_channel_order_or_timestamp():
    event = EventDecoder("8.0.9").decode(packet())
    assert event is not None
    assert event.type == "eeg"
    assert event.timestamp_us == 123456
    assert event.channels == ["EEG1", "EEG2", "EEG3", "EEG4"]
    assert event.values == [1.0, 2.0, 3.0, 4.0]


@pytest.mark.parametrize(
    "changes",
    [
        {"schema_version": 2},
        {"sdk_version": "7.1.1"},
        {"type": "invented"},
        {"values": [1.0]},
        {"channels": ["EEG1", "EEG1", "EEG3", "EEG4"]},
        {"values": [float("nan"), 2.0, 3.0, 4.0]},
        {"timestamp_us": -1},
        {"sequence": -1},
    ],
)
def test_rejects_malformed_native_contract(changes):
    with pytest.raises(ProtocolError):
        EventDecoder("8.0.9").decode(packet(**changes))


def test_rejects_reordered_events_and_keeps_last_valid_sequence():
    decoder = EventDecoder("8.0.9")
    decoder.decode(packet(sequence=2))
    with pytest.raises(ProtocolError):
        decoder.decode(packet(sequence=1))
    assert decoder.decode(packet(sequence=3)).sequence == 3


@pytest.mark.parametrize("line", ["not-json", "[]", "{}", "{" + "x" * 100001])
def test_rejects_non_event_and_oversized_lines(line):
    with pytest.raises(ProtocolError):
        EventDecoder("8.0.9").decode(line)
