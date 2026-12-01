"""Phase 1 tests: ExperimentStore CRUD, duplication, export/import & DAG safety."""

from __future__ import annotations

import json
import sqlite3
from contextlib import closing
from pathlib import Path

from fastapi.testclient import TestClient

from backend.app import create_app
from backend.visualization.contracts import (
    ChannelProjectionSpec,
    ExperimentPaneSpec,
    ExperimentSpec,
    LocalPlaybackSpec,
    LogicalInputRef,
    LogicalPlaybackGroupSpec,
    LogicalPlaybackMember,
    LogicalSourceSpec,
    LogicalTransformSpec,
)


def _sample_spec(name: str = "Alpha Baseline") -> ExperimentSpec:
    return ExperimentSpec(
        name=name,
        description="Two panes sharing one replay group and one Welch transform.",
        logicalSources=(
            LogicalSourceSpec(logicalId="src-1", kind="capture", captureId="cap-alpha"),
        ),
        logicalPlaybackGroups=(
            LogicalPlaybackGroupSpec(
                logicalGroupId="grp-1",
                loop=True,
                speed=1.0,
                members=(LogicalPlaybackMember(logicalSourceId="src-1"),),
            ),
        ),
        logicalTransforms=(
            LogicalTransformSpec(
                logicalTransformId="tx-1",
                transformId="welch_psd",
                transformVersion="1.0.0",
                params={"window_samples": 256, "hop_samples": 32},
                inputRefs={
                    "signal": LogicalInputRef(
                        refKind="source",
                        logicalId="src-1",
                        outputId="raw",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    )
                },
            ),
        ),
        panes=(
            ExperimentPaneSpec(
                paneId="pane-spec",
                title="Spectrogram",
                pluginId="scientific-spectrogram",
                userSlotRefs={
                    "signal": LogicalInputRef(
                        refKind="transform",
                        logicalId="tx-1",
                        outputId="psd",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    )
                },
                localPlayback=LocalPlaybackSpec(logicalGroupId="grp-1"),
            ),
            ExperimentPaneSpec(
                paneId="pane-psd",
                title="PSD",
                pluginId="scientific-psd-bands",
                userSlotRefs={
                    "signal": LogicalInputRef(
                        refKind="transform",
                        logicalId="tx-1",
                        outputId="psd",
                        projection=ChannelProjectionSpec(
                            channels=("AF7",), aggregationKind="single_channel"
                        ),
                    )
                },
                localPlayback=LocalPlaybackSpec(logicalGroupId="grp-1"),
            ),
        ),
    )


def test_experiment_crud_duplicate_export_import(tmp_path: Path) -> None:
    """CRUD, consistent duplicate ID remapping, export/import & real DB untouched."""
    real_db = Path("data/museboard.sqlite")
    real_mtime_before = real_db.stat().st_mtime if real_db.exists() else None

    db_path = tmp_path / "viz-exp.sqlite"
    app = create_app(database=db_path)
    with TestClient(app) as client:
        created_resp = client.post(
            "/api/visualization/experiments",
            json=_sample_spec().model_dump(mode="json"),
        )
        assert created_resp.status_code == 201
        created = created_resp.json()
        exp_id = created["id"]
        assert created["missingCaptureIds"] == ["cap-alpha"]
        assert created["unsupportedSchemaVersion"] is False

        listed = client.get("/api/visualization/experiments").json()
        assert len(listed) == 1
        assert listed[0]["id"] == exp_id
        assert listed[0]["paneCount"] == 2

        loaded = client.get(f"/api/visualization/experiments/{exp_id}").json()
        assert loaded["spec"]["name"] == "Alpha Baseline"

        dup_resp = client.post(
            f"/api/visualization/experiments/{exp_id}/duplicate",
            json={"name": "Alpha Variant"},
        )
        assert dup_resp.status_code == 201
        dup = dup_resp.json()
        assert dup["id"] != exp_id
        assert dup["spec"]["name"] == "Alpha Variant"
        orig_tx_id = created["spec"]["logicalTransforms"][0]["logicalTransformId"]
        dup_tx_id = dup["spec"]["logicalTransforms"][0]["logicalTransformId"]
        assert dup_tx_id != orig_tx_id
        p0_ref = dup["spec"]["panes"][0]["userSlotRefs"]["signal"]["logicalId"]
        p1_ref = dup["spec"]["panes"][1]["userSlotRefs"]["signal"]["logicalId"]
        assert p0_ref == p1_ref == dup_tx_id

        exported = client.get(f"/api/visualization/experiments/{exp_id}/export")
        assert exported.status_code == 200
        assert "attachment;" in exported.headers["content-disposition"]
        assert '"samples":' not in exported.text
        imported = client.post(
            "/api/visualization/experiments/import", json=exported.json()
        )
        assert imported.status_code == 201
        assert imported.json()["id"] != exp_id

        assert (
            client.delete(f"/api/visualization/experiments/{exp_id}").status_code == 204
        )
        assert client.get(f"/api/visualization/experiments/{exp_id}").status_code == 404

    if real_mtime_before is not None:
        assert real_db.stat().st_mtime == real_mtime_before


def test_experiment_rejects_cycles_raw_eeg_and_newer_schema_overwrite(
    tmp_path: Path,
) -> None:
    """Cyclic DAG (422), embedded raw EEG (422), and newer schema overwrite (409)."""
    db_path = tmp_path / "viz-exp-guard.sqlite"
    app = create_app(database=db_path)
    with TestClient(app) as client:
        exp_id = client.post(
            "/api/visualization/experiments",
            json=_sample_spec().model_dump(mode="json"),
        ).json()["id"]

        cyclic = _sample_spec("Cyclic").model_dump(mode="json")
        cyclic["logicalTransforms"] = [
            {
                "logicalTransformId": "tx-a",
                "transformId": "welch_psd",
                "transformVersion": "1.0.0",
                "params": {},
                "inputRefs": {
                    "signal": {
                        "refKind": "transform",
                        "logicalId": "tx-b",
                        "outputId": "psd",
                        "projection": {
                            "channels": ["AF7"],
                            "aggregationKind": "single_channel",
                        },
                    }
                },
            },
            {
                "logicalTransformId": "tx-b",
                "transformId": "welch_psd",
                "transformVersion": "1.0.0",
                "params": {},
                "inputRefs": {
                    "signal": {
                        "refKind": "transform",
                        "logicalId": "tx-a",
                        "outputId": "psd",
                        "projection": {
                            "channels": ["AF7"],
                            "aggregationKind": "single_channel",
                        },
                    }
                },
            },
        ]
        cyclic["panes"] = []
        assert (
            client.post("/api/visualization/experiments", json=cyclic).status_code
            == 422
        )

        raw_eeg = _sample_spec("Leak").model_dump(mode="json")
        raw_eeg["panes"][0]["pluginConfig"] = {"samples": [[1.0, 2.0]]}
        assert (
            client.post("/api/visualization/experiments", json=raw_eeg).status_code
            == 422
        )

        future_spec = _sample_spec("Future").model_dump(mode="json")
        future_spec["experimentSchemaVersion"] = 99
        future_spec["unknownFutureField"] = {"nested": True}
        with closing(sqlite3.connect(db_path)) as conn, conn:
            conn.execute(
                "UPDATE visualization_experiments "
                "SET schema_version=99, spec_json=? WHERE id=?",
                (json.dumps(future_spec), exp_id),
            )
        listed_future = client.get("/api/visualization/experiments")
        assert listed_future.status_code == 200
        loaded_future = client.get(f"/api/visualization/experiments/{exp_id}").json()
        assert loaded_future["unsupportedSchemaVersion"] is True
        assert loaded_future["rawSpec"]["unknownFutureField"] == {"nested": True}
        exported_future = client.get(f"/api/visualization/experiments/{exp_id}/export")
        assert exported_future.status_code == 200
        assert exported_future.json()["experimentSchemaVersion"] == 99
        overwrite_resp = client.put(
            f"/api/visualization/experiments/{exp_id}",
            json=_sample_spec("Overwrite").model_dump(mode="json"),
        )
        assert overwrite_resp.status_code == 409
        dup_future = client.post(
            f"/api/visualization/experiments/{exp_id}/duplicate",
            json={"name": "Copy"},
        )
        assert dup_future.status_code == 409
