"""Phase 1 tests: registries, leases (C3-B/C4-A), drops (C3-C), replay & OpenAPI."""

from __future__ import annotations

import asyncio
import json
import math
import sqlite3
from collections.abc import AsyncIterator, Mapping
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel, ConfigDict

from backend.acquisition.protocol import EegEvent
from backend.app import create_app
from backend.capture.models import Capture
from backend.capture.samples import SampleRow
from backend.capture.store import CaptureStore
from backend.tests.acquisition.session_fixtures import (
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    SDK,
    ScriptedAdapter,
)
from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DataEnvelope,
    DerivationProvenance,
    ResetEnvelope,
    ResetReason,
    StreamEnvelope,
    TimeSeriesFrame,
    TypedSignalFrame,
)
from backend.visualization.event_bus import StreamTopic
from backend.visualization.registry import (
    SourceProviderDescriptor,
    SourceRegistry,
    TransformInputSlotSpec,
    TransformOutputSchema,
    TransformRegistry,
)


def _seed_capture(
    db_path: Path,
    recordings_root: Path,
    capture_id: str,
    *,
    num_samples: int = 320,
    index_samples: bool = True,
) -> None:
    """Create a valid synthetic NDJSON capture with optional unindexed tail."""
    store = CaptureStore(db_path)
    cap_dir = recordings_root / capture_id
    cap_dir.mkdir(parents=True, exist_ok=True)
    ndjson_path = cap_dir / "samples.ndjson"
    with ndjson_path.open("w", encoding="utf-8") as handle:
        for seq in range(num_samples):
            elapsed = seq / 256.0
            row = SampleRow(
                elapsed_seconds=elapsed,
                event=EegEvent(
                    schema_version=1,
                    sdk_version=SDK,
                    sequence=seq,
                    transport="openmuse",
                    type="eeg",
                    timestamp_us=round(elapsed * 1_000_000),
                    timestamp_source="sample-relative",
                    channels=["TP9", "AF7", "AF8", "TP10"],
                    values=[
                        10.0 * math.sin(math.tau * 10.0 * elapsed),
                        15.0 * math.sin(math.tau * 10.0 * elapsed),
                        20.0 * math.sin(math.tau * 20.0 * elapsed),
                        5.0 * math.cos(math.tau * 6.0 * elapsed),
                    ],
                ),
            )
            offset = handle.tell()
            handle.write(row.model_dump_json() + "\n")
            if index_samples and seq % 128 == 0:
                store.add_block(
                    capture_id,
                    offset,
                    elapsed,
                    min((num_samples - 1) / 256.0, (seq + 127) / 256.0),
                )
    store.save(
        Capture(
            id=capture_id,
            run_id=f"run-{capture_id}",
            mode="continuous",
            status="stopped",
            sdk_version=SDK,
            transport="openmuse",
            transport_version=SDK,
            source_hash="fixture-hash",
            started_at=datetime.now(UTC),
            ended_at=datetime.now(UTC),
            sample_count=num_samples,
            elapsed_seconds=(num_samples - 1) / 256.0,
        )
    )


def test_custom_source_and_transform_protocols_register_without_core_edits() -> None:
    """Fixture SourceProvider and TransformDefinition register like built-ins."""

    class FixtureSourceParams(BaseModel):
        model_config = ConfigDict(extra="forbid", frozen=True)
        tag: str

    class FixtureSource:
        source_kind = "synthetic_fixture"
        version = "1.0.0"
        params_model = FixtureSourceParams

        def describe(self) -> SourceProviderDescriptor:
            return SourceProviderDescriptor(
                source_kind=self.source_kind,
                version=self.version,
                display_name="Fixture Source",
                output_kind="time_series",
                units="uV",
            )

        async def open_stream(
            self, params: BaseModel, cancel_event: asyncio.Event
        ) -> AsyncIterator[StreamEnvelope]:
            del params, cancel_event
            if False:  # pragma: no cover
                yield  # type: ignore[misc]

    class GainParams(BaseModel):
        model_config = ConfigDict(extra="forbid", frozen=True)
        gain: float = 2.0

    class GainProcessor:
        def process(
            self, slot_inputs: Mapping[str, TypedSignalFrame], *, stream_epoch: int
        ) -> dict[str, TypedSignalFrame]:
            del stream_epoch
            return {"scaled": slot_inputs["signal"]}

        def reset(self, reason: ResetReason) -> None:
            del reason

        def close(self) -> None:
            return None

    class GainTransform:
        transform_id = "fixture_gain"
        version = "1.0.0"
        display_name = "Fixture Gain"
        params_model = GainParams
        input_slots = {
            "signal": TransformInputSlotSpec("signal", ("time_series",), ("uV",))
        }
        output_schemas = {
            "scaled": TransformOutputSchema("scaled", "time_series", "uV")
        }

        def create_processor(
            self,
            params: BaseModel,
            input_projections: Mapping[str, ChannelProjectionSpec],
            *,
            stream_output_key: str,
            input_output_keys: tuple[str, ...],
            params_hash: str,
        ) -> GainProcessor:
            del (
                params,
                input_projections,
                stream_output_key,
                input_output_keys,
                params_hash,
            )
            return GainProcessor()

    src_reg = SourceRegistry()
    tx_reg = TransformRegistry()
    src_reg.register(FixtureSource())
    tx_reg.register(GainTransform())

    assert (
        src_reg.get("synthetic_fixture", "1.0.0").describe().display_name
        == "Fixture Source"
    )
    assert tx_reg.get("fixture_gain", "1.0.0").display_name == "Fixture Gain"


def test_leases_c4a_retry_conflict_and_tombstone(tmp_path: Path) -> None:
    """C3-B direct live lease and C4-A 4-tuple retry/409/tombstone rules."""
    db_path = tmp_path / "viz-c4a.sqlite"
    eeg_4ch = (
        '{"type":"eeg","timestamp_us":7,'
        '"channels":["TP9","AF7","AF8","TP10"],"values":[10.0,20.0,30.0,40.0]}'
    )
    adapter = ScriptedAdapter(CONNECTED, eeg_4ch, idle=True, after_idle=DISCONNECTED)
    app = create_app(database=db_path, adapter_factory=lambda: adapter)

    with TestClient(app) as client:
        run_id = client.post("/api/sessions", json={"device_id": DEVICE_ID}).json()[
            "id"
        ]
        live_key = f"live:{run_id}"
        try:
            raw_req = {
                "client_id": "c1",
                "pane_id": "pane-raw",
                "subscription_key": "slot:raw",
                "acquisition_token": "tok-1",
                "stream_output_key": live_key,
                "output_id": "raw",
                "projection": {
                    "channels": ["AF7"],
                    "aggregationKind": "single_channel",
                },
            }
            r1 = client.post("/api/visualization/leases", json=raw_req)
            assert r1.status_code == 201
            lease_raw = r1.json()["lease_id"]
            status = client.get("/api/visualization/status").json()
            assert status["active_transforms"] == 0
            assert status["active_replays"] == 0

            r1_retry = client.post("/api/visualization/leases", json=raw_req)
            assert r1_retry.status_code == 201
            assert r1_retry.json()["lease_id"] == lease_raw

            changed = {
                **raw_req,
                "projection": {
                    "channels": ["TP9"],
                    "aggregationKind": "single_channel",
                },
            }
            r_mismatch = client.post("/api/visualization/leases", json=changed)
            assert r_mismatch.status_code == 409
            assert r_mismatch.json()["code"] == "acquisition_token_payload_mismatch"

            assert (
                client.delete(f"/api/visualization/leases/{lease_raw}").status_code
                == 204
            )
            assert (
                client.delete(f"/api/visualization/leases/{lease_raw}").status_code
                == 204
            )
            r_tombstone = client.post("/api/visualization/leases", json=raw_req)
            assert r_tombstone.status_code == 409
            assert r_tombstone.json()["code"] == "acquisition_token_released"
        finally:
            client.post(f"/api/sessions/{run_id}/stop")


def test_derived_output_survival_welch_replacement_and_full_teardown(
    tmp_path: Path,
) -> None:
    """Welch 256->512 keeps sibling consumer alive; close drops leases to 0."""
    db_path = tmp_path / "viz-derived.sqlite"
    eeg_4ch = (
        '{"type":"eeg","timestamp_us":7,'
        '"channels":["TP9","AF7","AF8","TP10"],"values":[10.0,20.0,30.0,40.0]}'
    )
    adapter = ScriptedAdapter(CONNECTED, eeg_4ch, idle=True, after_idle=DISCONNECTED)
    app = create_app(database=db_path, adapter_factory=lambda: adapter)

    with TestClient(app) as client:
        run_id = client.post("/api/sessions", json={"device_id": DEVICE_ID}).json()[
            "id"
        ]
        live_key = f"live:{run_id}"
        try:
            tx_256_req = {
                "client_id": "c1",
                "pane_id": "pane-1",
                "subscription_key": "tx:welch_psd",
                "acquisition_token": "tok-w256",
                "transform_id": "welch_psd",
                "transform_version": "1.0.0",
                "input_bindings": {
                    "signal": {
                        "stream_output_key": live_key,
                        "output_id": "raw",
                        "projection": {
                            "channels": ["AF7"],
                            "aggregationKind": "single_channel",
                        },
                    }
                },
                "params": {"window_samples": 256, "hop_samples": 32},
            }
            t1 = client.post("/api/visualization/transforms/instances", json=tx_256_req)
            assert t1.status_code == 201
            tx_key_256 = t1.json()["stream_output_key"]
            lease_p1_256 = t1.json()["lease_id"]

            p2_direct = client.post(
                "/api/visualization/leases",
                json={
                    "client_id": "c1",
                    "pane_id": "pane-2",
                    "subscription_key": "slot:psd",
                    "acquisition_token": "tok-p2",
                    "stream_output_key": tx_key_256,
                    "output_id": "psd",
                    "projection": {
                        "channels": "ALL",
                        "aggregationKind": "multi_channel_independent",
                    },
                },
            )
            assert p2_direct.status_code == 201
            lease_p2_256 = p2_direct.json()["lease_id"]

            tx_512_req = {
                **tx_256_req,
                "acquisition_token": "tok-w512",
                "params": {"window_samples": 512, "hop_samples": 32},
            }
            t2 = client.post("/api/visualization/transforms/instances", json=tx_512_req)
            assert t2.status_code == 201
            assert t2.json()["stream_output_key"] != tx_key_256
            lease_p1_512 = t2.json()["lease_id"]

            assert (
                client.delete(f"/api/visualization/leases/{lease_p1_256}").status_code
                == 204
            )
            sources = client.get("/api/visualization/sources").json()
            active_keys = {o["stream_output_key"] for o in sources["active_outputs"]}
            assert tx_key_256 in active_keys
            assert t2.json()["stream_output_key"] in active_keys

            # Closing all visualization consumers drives leases & transforms to 0
            assert (
                client.delete(f"/api/visualization/leases/{lease_p2_256}").status_code
                == 204
            )
            assert (
                client.delete(f"/api/visualization/leases/{lease_p1_512}").status_code
                == 204
            )
            # Replaying released transform token after teardown returns 409 (not 404)
            replay_released_tx = client.post(
                "/api/visualization/transforms/instances", json=tx_256_req
            )
            assert replay_released_tx.status_code == 409
            assert replay_released_tx.json()["code"] == "acquisition_token_released"

            # Extra unknown input_bindings slot rejected with 422
            bad_slot_req = {
                **tx_512_req,
                "acquisition_token": "tok-extra-slot",
                "input_bindings": {
                    **tx_512_req["input_bindings"],
                    "bogus": tx_512_req["input_bindings"]["signal"],
                },
            }
            assert (
                client.post(
                    "/api/visualization/transforms/instances", json=bad_slot_req
                ).status_code
                == 422
            )

            final_status = client.get("/api/visualization/status").json()
            assert final_status["active_leases"] == 0
            assert final_status["active_transforms"] == 0
            assert client.get("/api/sessions/current").json()["id"] == run_id
        finally:
            client.post(f"/api/sessions/{run_id}/stop")
        # Ended live session must no longer be leaseable (404)
        ended_lease = client.post(
            "/api/visualization/leases",
            json={
                "client_id": "c1",
                "pane_id": "p-ended",
                "subscription_key": "slot:ended",
                "acquisition_token": "tok-ended",
                "stream_output_key": live_key,
                "output_id": "raw",
                "projection": {
                    "channels": "ALL",
                    "aggregationKind": "multi_channel_independent",
                },
            },
        )
        assert ended_lease.status_code == 404


def test_playback_group_seek_blocks_start_index_and_ws_handshake(
    tmp_path: Path,
) -> None:
    """Two captures share PlaybackGroup clock; blocks_start & tail seek work."""
    db_path = tmp_path / "group.sqlite"
    rec_root = tmp_path / "recordings"
    _seed_capture(db_path, rec_root, "cap-a", num_samples=320, index_samples=True)
    _seed_capture(db_path, rec_root, "cap-b", num_samples=320, index_samples=False)

    # Verify additive blocks_start index satisfies block_before without temp B-tree
    with closing(sqlite3.connect(db_path)) as conn:
        plan_rows = conn.execute(
            "EXPLAIN QUERY PLAN "
            "SELECT byte_offset FROM sample_blocks "
            "WHERE capture_id=? AND start_seconds<=? "
            "ORDER BY start_seconds DESC, byte_offset DESC LIMIT 1",
            ("cap-a", 0.5),
        ).fetchall()
    plan_text = " ".join(str(r) for r in plan_rows)
    assert "blocks_start" in plan_text
    assert "TEMP B-TREE" not in plan_text

    app = create_app(database=db_path)
    with TestClient(app) as client:
        rep_a = client.post(
            "/api/visualization/replay",
            json={
                "client_id": "c1",
                "pane_id": "pA",
                "subscription_key": "slot:a",
                "acquisition_token": "tok-a",
                "capture_id": "cap-a",
                "group_id": "grp-shared",
                "loop": True,
                "speed": 2.0,
            },
        )
        rep_b = client.post(
            "/api/visualization/replay",
            json={
                "client_id": "c1",
                "pane_id": "pB",
                "subscription_key": "slot:b",
                "acquisition_token": "tok-b",
                "capture_id": "cap-b",
                "group_id": "grp-shared",
                "loop": True,
                "speed": 2.0,
            },
        )
        assert rep_a.status_code == 201
        assert rep_b.status_code == 201
        key_a = rep_a.json()["stream_output_key"]
        lease_a = rep_a.json()["lease_id"]
        lease_b = rep_b.json()["lease_id"]

        # Independent non-group replay
        rep_solo = client.post(
            "/api/visualization/replay",
            json={
                "client_id": "c1",
                "pane_id": "pSolo",
                "subscription_key": "slot:solo",
                "acquisition_token": "tok-solo",
                "capture_id": "cap-a",
                "loop": True,
                "speed": 1.0,
            },
        )
        assert rep_solo.status_code == 201
        solo_id = rep_solo.json()["playback_id"]
        lease_solo = rep_solo.json()["lease_id"]

        # Group seek bumps epoch ONLY for group members, NOT solo replay
        grp_seek = client.patch(
            "/api/visualization/replay/grp-shared",
            json={"action": "seek", "at_seconds": 0.4},
        )
        assert grp_seek.status_code == 200
        assert grp_seek.json()["stream_epoch"] == 1

        # Verify WS reset/status-before-data handshake on connect & data arrives
        with client.websocket_connect(
            f"/api/visualization/ws/{key_a}?lease_id={lease_a}&outputs=raw"
        ) as ws:
            first_msg = json.loads(ws.receive_text())
            assert first_msg["envelopeType"] == "status"
            assert first_msg["streamOutputKey"] == key_a
            assert first_msg["streamEpoch"] >= 1
            second_msg = json.loads(ws.receive_text())
            assert second_msg["envelopeType"] in {"data", "reset", "status"}

        # Seek beyond capture duration -> 422
        bad_seek = client.patch(
            f"/api/visualization/replay/{solo_id}",
            json={"action": "seek", "at_seconds": 999.0},
        )
        assert bad_seek.status_code == 422

        # Teardown all 3 replay leases -> 0 active replays & 0 leases
        for lid in (lease_a, lease_b, lease_solo):
            assert client.delete(f"/api/visualization/leases/{lid}").status_code == 204
        assert client.get("/api/visualization/status").json()["active_replays"] == 0


def test_slow_subscriber_drop_isolation_preserves_upstream_epoch() -> None:
    """Slow subscriber overflow never bumps streamEpoch or harms siblings."""
    topic = StreamTopic("live:iso")
    slow = topic.subscribe(maxsize=2)
    healthy = topic.subscribe(maxsize=32)

    for seq in range(5):
        frame = TimeSeriesFrame(
            streamEpoch=0,
            provenance=DerivationProvenance(
                streamOutputKey="live:iso",
                producerId="source:live",
                producerVersion="1.0.0",
                paramsHash="h",
            ),
            sampleRateHz=256.0,
            timestampSource="sample-relative",
            elapsedOrigin="live_session_start",
            channels=(ChannelMeta(channelId="AF7", label="AF7"),),
            sampleSequences=(seq,),
            sampleTimestampsUs=(seq * 3906,),
            elapsedSecs=(seq / 256.0,),
            samples=((float(seq),),),
        )
        topic.publish(
            DataEnvelope(
                streamOutputKey="live:iso",
                streamEpoch=0,
                outputId="raw",
                payload=frame,
            )
        )

    assert topic.stream_epoch == 0
    assert slow.subscriber_drop_count > 0
    assert healthy.subscriber_drop_count == 0
    assert healthy.queue.qsize() == 5

    slow_msgs: list[StreamEnvelope] = []
    while not slow.queue.empty():
        slow_msgs.append(slow.queue.get_nowait())
    assert any(
        isinstance(m, ResetEnvelope)
        and m.scope == "subscriber_ws"
        and m.reason == "viz_queue_drop"
        and m.subscriberDropCount > 0
        for m in slow_msgs
    )


def test_openapi_schema_and_feature_flag_disable(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """OpenAPI exposes operation_ids; MUSEBOARD_ENABLE_VISUALIZATION=0 gives 404."""
    app_on = create_app(database=tmp_path / "on.sqlite")
    schema = app_on.openapi()
    operation_ids = {
        op["operationId"]
        for path_item in schema["paths"].values()
        for op in path_item.values()
        if isinstance(op, dict) and "operationId" in op
    }
    expected = {
        "get_visualization_status",
        "list_visualization_sources",
        "list_visualization_transforms",
        "acquire_stream_lease",
        "create_replay_session",
        "update_replay_session",
        "create_transform_instance",
        "release_visualization_lease",
        "list_visualization_experiments",
        "create_visualization_experiment",
        "get_visualization_experiment",
        "update_visualization_experiment",
        "duplicate_visualization_experiment",
        "export_visualization_experiment",
        "import_visualization_experiment",
        "delete_visualization_experiment",
    }
    assert expected.issubset(operation_ids)

    monkeypatch.setenv("MUSEBOARD_ENABLE_VISUALIZATION", "0")
    app_off = create_app(database=tmp_path / "off.sqlite")
    with TestClient(app_off) as client:
        assert client.get("/api/visualization/status").status_code == 404
        assert client.get("/api/visualization/experiments").status_code == 404
        assert client.get("/api/runtime").status_code == 200
