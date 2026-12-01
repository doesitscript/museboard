"""F14 & F15 regression tests: single app composition, disabled import isolation,
and bounded enqueue-only live acquisition observer seam.
"""

from __future__ import annotations

import os
import subprocess
import sys
import time
import warnings
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from backend.acquisition.protocol import EegEvent
from backend.app import create_app
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DISCONNECTED,
    EEG,
    SDK,
    ScriptedAdapter,
)
from backend.visualization.api import VisualizationService
from backend.visualization.contracts import (
    DataEnvelope,
    EndEnvelope,
    StreamEnvelope,
    TimeSeriesFrame,
)
from backend.visualization.event_bus import VisualizationEventBus


def _adapter_factory() -> ScriptedAdapter:
    return ScriptedAdapter(CONNECTED, EEG, DISCONNECTED, idle=True)


def _make_eeg(seq: int, val: float = 1.0) -> EegEvent:
    return EegEvent(
        schema_version=1,
        sdk_version=SDK,
        sequence=seq,
        type="eeg",
        timestamp_us=seq * 3906,
        timestamp_source="sample-relative",
        channels=["TP9", "AF7", "AF8", "TP10"],
        values=[val, val * 2.0, val * 3.0, val * 4.0],
    )


def test_f14_single_visualization_service_reaper_and_zero_duplicate_openapi_warnings(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """F14: Canonical create_app mounts viz once (1 service, 1 reaper, 0 dupes)."""
    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "1")
    created: list[VisualizationService] = []
    orig_init = VisualizationService.__init__

    def tracked_init(
        self: VisualizationService, *args: object, **kwargs: object
    ) -> None:
        orig_init(self, *args, **kwargs)  # type: ignore[arg-type]
        created.append(self)

    with patch.object(VisualizationService, "__init__", tracked_init):
        app = create_app(
            database=tmp_path / "f14.sqlite",
            adapter_factory=_adapter_factory,
        )
        # Verify zero duplicate operation IDs when generating OpenAPI schema
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            schema = app.openapi()
        dup_warnings = [w for w in caught if "Duplicate Operation ID" in str(w.message)]
        assert dup_warnings == []
        assert "/api/visualization/status" in schema["paths"]

        with TestClient(app) as client:
            resp = client.get("/api/visualization/status")
            assert resp.status_code == 200
            assert len(created) == 1
            reaper = created[0].leases._reaper_task  # noqa: SLF001
            assert reaper is not None
            assert not reaper.done()

        # Complete shutdown cancels the single reaper task
        assert created[0].leases._reaper_task is None  # noqa: SLF001


def test_f14_disabled_flag_imports_zero_visualization_modules(tmp_path: Path) -> None:
    """F14: With flag=0, importing app/acquisition never imports visualization."""
    code = (
        "import sys; "
        "from pathlib import Path; "
        "from backend.app import create_app; "
        f"app = create_app(database=Path({str(tmp_path / 'off.sqlite')!r})); "
        "viz_mods = [m for m in sys.modules "
        "if m == 'backend.visualization' or m.startswith('backend.visualization.')]; "
        "assert not viz_mods, f'Unexpected visualization imports: {viz_mods}'"
    )
    env = {**os.environ, "MUSEBOARD_ENABLE_VISUALIZATION": "0"}
    proc = subprocess.run(  # noqa: S603 -- Controlled test interpreter.
        [sys.executable, "-c", code],
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr or proc.stdout


@pytest.mark.anyio
async def test_f15_slow_internal_listener_does_not_block_offer_live_eeg() -> None:
    """F15: offer_live_eeg returns immediately even with a 40ms listener."""
    bus = VisualizationEventBus(live_batch_size=1)
    bus.start()
    seen: list[StreamEnvelope] = []

    def slow_listener(env: StreamEnvelope) -> None:
        time.sleep(0.04)
        seen.append(env)

    bus.topic("live:run-f15").add_internal_listener(slow_listener)
    event = _make_eeg(1, 1.0)
    try:
        t0 = time.monotonic()
        bus.offer_live_eeg("run-f15", event)
        elapsed_ms = (time.monotonic() - t0) * 1000.0
        assert elapsed_ms < 15.0, (
            f"offer_live_eeg blocked caller for {elapsed_ms:.2f}ms"
        )
        await bus.drain_live()
        assert any(isinstance(e, DataEnvelope) for e in seen)
    finally:
        await bus.close()


@pytest.mark.anyio
async def test_f15_bounded_ingest_drops_and_preserves_end_ordering() -> None:
    """F15: Saturated live ingest drops oldest and preserves EndEnvelope order."""
    bus = VisualizationEventBus(live_batch_size=1, live_ingest_maxsize=4)
    received: list[StreamEnvelope] = []
    bus.topic("live:run-sat").add_internal_listener(received.append)

    # Enqueue 10 samples before consumer runs -> bounded queue drops oldest 6
    for seq in range(10):
        bus.offer_live_eeg("run-sat", _make_eeg(seq, float(seq)))
    bus.end_live_session("run-sat")
    assert bus.live_ingest_drop_count >= 6

    bus.start()
    try:
        await bus.drain_live()
    finally:
        await bus.close()

    data_envs = [e for e in received if isinstance(e, DataEnvelope)]
    end_envs = [e for e in received if isinstance(e, EndEnvelope)]
    assert len(data_envs) >= 1
    assert len(end_envs) == 1
    assert received[-1] is end_envs[0]
    assert any(
        isinstance(e.payload, TimeSeriesFrame)
        and e.payload.vizTransportDropCountBeforeBatch > 0
        for e in data_envs
    )
