from pathlib import Path
from types import SimpleNamespace

import pytest

from backend.labs import runtime
from backend.labs.catalog import load_catalog
from backend.labs.platforms.base import HostInfo
from backend.labs.protocol import EventDecoder, ProtocolError

ROOT = Path(__file__).resolve().parents[3]


@pytest.mark.parametrize("metadata", ['{"vcs_info":{"commit_id":"other"}}', "{}"])
def test_matching_version_alone_does_not_prove_the_locked_source(
    monkeypatch: pytest.MonkeyPatch, metadata: str
):
    monkeypatch.setattr(runtime, "find_spec", lambda _: object())
    monkeypatch.setattr(runtime, "version", lambda _: "0.1.8")
    monkeypatch.setattr(
        runtime,
        "distribution",
        lambda _: SimpleNamespace(read_text=lambda _: metadata),
        raising=False,
    )
    assert not runtime.openmuse_available()


@pytest.mark.parametrize("system", ["Darwin", "Linux"])
def test_default_transport_is_independent_of_vendor_sdk_and_xcode(
    monkeypatch: pytest.MonkeyPatch, system: str
):
    monkeypatch.delenv("MUSEBOARD_TRANSPORT", raising=False)
    monkeypatch.delenv("MUSEBOARD_SDK_ROOT", raising=False)
    monkeypatch.setattr(runtime, "openmuse_available", lambda: True)
    case = load_catalog(ROOT)[0]
    readiness = runtime.selected_acquisition_preflight(
        case, root=ROOT, host=HostInfo(system, "x86_64"), compiler_ready=False
    )
    assert readiness.status == "ready"
    assert readiness.transport == "openmuse"
    assert any("not validated" in note for note in readiness.notes)
    if system == "Linux":
        assert any("BlueZ" in note for note in readiness.notes)


def test_bad_configuration_and_missing_dependency_do_not_silently_fallback(
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setenv("MUSEBOARD_TRANSPORT", "unknown")
    monkeypatch.setattr(runtime, "openmuse_available", lambda: False)
    case = load_catalog(ROOT)[0]
    result = runtime.selected_acquisition_preflight(
        case, root=ROOT, host=HostInfo("Windows", "x86_64"), compiler_ready=True
    )
    assert result.status == "blocked"
    assert len(result.reasons) == 3
    with pytest.raises(ProtocolError, match="configuration"):
        runtime.create_acquisition_adapter(case, ROOT)


def test_transport_identity_cannot_be_confused_with_selected_sample_sdk():
    event = (
        '{"schema_version":1,"sdk_version":"8.0.5","sequence":0,'
        '"transport":"openmuse","type":"devices","devices":[]}'
    )
    with pytest.raises(ProtocolError, match="transport"):
        EventDecoder("8.0.5", "libmuse").decode(event)
    assert EventDecoder("8.0.5", "openmuse").decode(event).transport == "openmuse"


def test_configured_version_is_reported_only_for_verified_openmuse(monkeypatch):
    case = load_catalog(ROOT)[0]
    monkeypatch.delenv("MUSEBOARD_TRANSPORT", raising=False)
    for available, expected in [(True, "0.1.8"), (False, None)]:
        monkeypatch.setattr(
            runtime, "openmuse_available", lambda available=available: available
        )
        result = runtime.selected_acquisition_preflight(
            case, root=ROOT, host=HostInfo("Darwin", "x86_64"), compiler_ready=False
        )
        assert result.transport_version == expected
