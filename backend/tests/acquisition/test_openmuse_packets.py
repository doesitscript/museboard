import numpy as np
import pytest

from backend.acquisition.openmuse_packets import PacketDecoder
from backend.acquisition.protocol import ProtocolError


def block(data: list[list[float]]) -> dict[str, object]:
    return {
        "data": np.array(data, dtype=np.float32),
        "n_samples": len(data),
        "n_channels": len(data[0]),
        "pkt_time_raw": 100,
        "pkt_index": 1,
        "subpkt_index": 0,
    }


def test_selects_primary_channels_without_presenting_auxiliary_as_contact_quality():
    decoded = {
        "EEG": [block([[1, 2, 3, 4, 90, 91, 92, 93], [5, 6, 7, 8, 94, 95, 96, 97]])]
    }
    decoder = PacketDecoder(lambda _: decoded)
    first = decoder.feed("fixture-characteristic", b"fixture")
    second = decoder.feed("fixture-characteristic", b"fixture")
    assert [sample.values for sample in first] == [(1, 2, 3, 4), (5, 6, 7, 8)]
    assert [sample.timestamp_us for sample in first + second] == [0, 3906, 7812, 11718]


@pytest.mark.parametrize(
    "bad",
    [
        {"EEG": [block([[1, 2, float("nan"), 4]])]},
        {"EEG": [block([[1, 2, 3]])]},
        {"EEG": [{**block([[1, 2, 3, 4]]), "n_samples": 99}]},
        {"EEG": "private-invalid-packet"},
    ],
)
def test_rejects_invalid_decoder_results_without_echoing_sensor_values(bad):
    with pytest.raises(ProtocolError, match="Invalid OpenMuse EEG packet"):
        PacketDecoder(lambda _: bad).feed("fixture", b"private-bytes")


def test_non_eeg_packets_do_not_create_fake_samples():
    assert (
        PacketDecoder(lambda _: {"EEG": [], "BATTERY": []}).feed("fixture", b"fixture")
        == []
    )
