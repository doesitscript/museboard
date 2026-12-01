"""SQLite storage for versioned logical visualization experiments (zero raw EEG).

Capability: visualization workspace (Phase 1, F07, C2-G).
Stores ONLY ExperimentSpec logical graphs inside MUSEBOARD_DB using atomic SQLite
transactions matching CaptureStore. Validates DAG acyclicity, ref integrity,
schema-version overwrite protection (409 even when newer schemas add unknown
fields), missing captures, and marker drift.
"""

from __future__ import annotations

import copy
import json
import sqlite3
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from pydantic import ValidationError

from backend.capture.store import CaptureStore
from backend.visualization.contracts import (
    EXPERIMENT_SCHEMA_VERSION,
    ExperimentPaneSpec,
    ExperimentRecord,
    ExperimentSpec,
    ExperimentSummary,
    LocalPlaybackSpec,
    LogicalInputRef,
    LogicalPlaybackGroupSpec,
    LogicalPlaybackMember,
    LogicalSourceSpec,
    LogicalTransformSpec,
    MarkerDriftWarning,
)

FORBIDDEN_MANIFEST_KEYS = frozenset(
    {
        "samples",
        "sampleSequences",
        "sampleTimestampsUs",
        "elapsedSecs",
        "raw_eeg",
        "eeg_values",
        "lease_id",
        "streamOutputKey",
        "playbackId",
    }
)


class ExperimentNotFoundError(LookupError):
    """Experiment ID does not exist (404)."""


class ExperimentValidationError(ValueError):
    """Experiment manifest failed DAG, reference, or raw-EEG validation (422)."""


class ExperimentVersionConflictError(RuntimeError):
    """Attempted to overwrite an experiment saved with a newer unknown schema (409)."""


def _check_no_forbidden_keys(value: object, path: str = "spec") -> None:
    if isinstance(value, dict):
        for key, item in value.items():
            if key in FORBIDDEN_MANIFEST_KEYS:
                raise ExperimentValidationError(
                    f"Manifest must not embed forbidden field {key!r} ({path})."
                )
            _check_no_forbidden_keys(item, f"{path}.{key}")
    elif isinstance(value, list | tuple):
        for idx, item in enumerate(value):
            _check_no_forbidden_keys(item, f"{path}[{idx}]")


def validate_experiment_graph(spec: ExperimentSpec) -> None:
    """Validate ref integrity, DAG acyclicity, and zero embedded raw EEG payloads."""
    _check_no_forbidden_keys(spec.model_dump(mode="json"))
    source_map = {src.logicalId: src for src in spec.logicalSources}
    if len(source_map) != len(spec.logicalSources):
        raise ExperimentValidationError("Duplicate logicalSource IDs.")

    source_ids = set(source_map.keys())
    group_ids = _validate_groups(spec.logicalPlaybackGroups, source_map)
    tx_map = {tx.logicalTransformId: tx for tx in spec.logicalTransforms}
    if len(tx_map) != len(spec.logicalTransforms):
        raise ExperimentValidationError("Duplicate logicalTransform IDs.")

    tx_ids = set(tx_map.keys())
    for tx in spec.logicalTransforms:
        for ref in tx.inputRefs.values():
            _validate_ref(ref, source_ids, tx_ids)
    _assert_acyclic(tx_map)
    _validate_panes(spec.panes, source_ids, tx_ids, group_ids)


def _validate_groups(
    groups: tuple[LogicalPlaybackGroupSpec, ...],
    source_map: dict[str, LogicalSourceSpec],
) -> set[str]:
    group_ids = {grp.logicalGroupId for grp in groups}
    if len(group_ids) != len(groups):
        raise ExperimentValidationError("Duplicate logicalPlaybackGroup IDs.")
    for grp in groups:
        for member in grp.members:
            src = source_map.get(member.logicalSourceId)
            if src is None:
                raise ExperimentValidationError(
                    f"PlaybackGroup {grp.logicalGroupId!r} references unknown source "
                    f"{member.logicalSourceId!r}."
                )
            if src.kind != "capture":
                raise ExperimentValidationError(
                    f"PlaybackGroup {grp.logicalGroupId!r} can only contain captures."
                )
    return group_ids


def _validate_panes(
    panes: tuple[ExperimentPaneSpec, ...],
    source_ids: set[str],
    tx_ids: set[str],
    group_ids: set[str],
) -> None:
    pane_ids: set[str] = set()
    for pane in panes:
        if pane.paneId in pane_ids:
            raise ExperimentValidationError(f"Duplicate paneId {pane.paneId!r}.")
        pane_ids.add(pane.paneId)
        if (
            pane.localPlayback.logicalGroupId is not None
            and pane.localPlayback.logicalGroupId not in group_ids
        ):
            raise ExperimentValidationError(
                f"Pane {pane.paneId!r} references unknown logicalGroupId."
            )
        for ref in pane.userSlotRefs.values():
            if ref is not None:
                _validate_ref(ref, source_ids, tx_ids)


def _validate_ref(ref: LogicalInputRef, source_ids: set[str], tx_ids: set[str]) -> None:
    if ref.refKind == "source" and ref.logicalId not in source_ids:
        raise ExperimentValidationError(
            f"Unknown logical source reference {ref.logicalId!r}."
        )
    if ref.refKind == "transform" and ref.logicalId not in tx_ids:
        raise ExperimentValidationError(
            f"Unknown logical transform reference {ref.logicalId!r}."
        )


def _assert_acyclic(tx_map: dict[str, LogicalTransformSpec]) -> None:
    state: dict[str, int] = {}

    def visit(tx_id: str) -> None:
        mark = state.get(tx_id, 0)
        if mark == 1:
            raise ExperimentValidationError(
                f"Cyclic logicalTransforms DAG detected at {tx_id!r}."
            )
        if mark == 2:  # noqa: PLR2004
            return
        state[tx_id] = 1
        for ref in tx_map[tx_id].inputRefs.values():
            if ref.refKind == "transform":
                visit(ref.logicalId)
        state[tx_id] = 2

    for tx_id in tx_map:
        visit(tx_id)


def _remap_nested_strings(value: object, remap: dict[str, str]) -> object:
    """Deep-copy JSON-like structure replacing any exact matching logical/pane IDs."""
    if isinstance(value, str):
        return remap.get(value, value)
    if isinstance(value, dict):
        return {
            remap.get(k, k) if isinstance(k, str) else k: _remap_nested_strings(
                v, remap
            )
            for k, v in value.items()
        }
    if isinstance(value, list):
        return [_remap_nested_strings(item, remap) for item in value]
    return copy.deepcopy(value)


def remap_experiment_ids(spec: ExperimentSpec, new_name: str) -> ExperimentSpec:
    """Remap all logical IDs & pane IDs while preserving sharing topology."""
    src_remap = {src.logicalId: f"src-{uuid4().hex[:8]}" for src in spec.logicalSources}
    grp_remap = {
        grp.logicalGroupId: f"grp-{uuid4().hex[:8]}"
        for grp in spec.logicalPlaybackGroups
    }
    tx_remap = {
        tx.logicalTransformId: f"tx-{uuid4().hex[:8]}" for tx in spec.logicalTransforms
    }
    pane_remap = {pane.paneId: f"pane-{uuid4().hex[:8]}" for pane in spec.panes}

    def remap_ref(ref: LogicalInputRef) -> LogicalInputRef:
        target = (
            src_remap[ref.logicalId]
            if ref.refKind == "source"
            else tx_remap[ref.logicalId]
        )
        return ref.model_copy(update={"logicalId": target})

    new_sources = tuple(
        LogicalSourceSpec(**{**src.model_dump(), "logicalId": src_remap[src.logicalId]})
        for src in spec.logicalSources
    )
    new_groups = tuple(
        LogicalPlaybackGroupSpec(
            logicalGroupId=grp_remap[grp.logicalGroupId],
            loop=grp.loop,
            speed=grp.speed,
            members=tuple(
                LogicalPlaybackMember(
                    logicalSourceId=src_remap[m.logicalSourceId],
                    memberOffsetSec=m.memberOffsetSec,
                    syncAnchorMarkerId=m.syncAnchorMarkerId,
                    syncAnchorRevision=m.syncAnchorRevision,
                )
                for m in grp.members
            ),
        )
        for grp in spec.logicalPlaybackGroups
    )
    new_transforms = tuple(
        LogicalTransformSpec(
            logicalTransformId=tx_remap[tx.logicalTransformId],
            transformId=tx.transformId,
            transformVersion=tx.transformVersion,
            params=copy.deepcopy(tx.params),
            inputRefs={slot: remap_ref(ref) for slot, ref in tx.inputRefs.items()},
        )
        for tx in spec.logicalTransforms
    )
    new_panes = tuple(
        ExperimentPaneSpec(
            paneId=pane_remap[pane.paneId],
            title=pane.title,
            pluginId=pane.pluginId,
            pluginVersion=pane.pluginVersion,
            configSchemaVersion=pane.configSchemaVersion,
            pluginConfig=copy.deepcopy(pane.pluginConfig),
            presetId=pane.presetId,
            userSlotRefs={
                slot: (remap_ref(ref) if ref is not None else None)
                for slot, ref in pane.userSlotRefs.items()
            },
            localPlayback=LocalPlaybackSpec(
                loop=pane.localPlayback.loop,
                speed=pane.localPlayback.speed,
                startSeconds=pane.localPlayback.startSeconds,
                endSeconds=pane.localPlayback.endSeconds,
                logicalGroupId=(
                    grp_remap[pane.localPlayback.logicalGroupId]
                    if pane.localPlayback.logicalGroupId is not None
                    else None
                ),
            ),
        )
        for pane in spec.panes
    )
    remapped_layout = _remap_nested_strings(spec.layout, pane_remap)
    return ExperimentSpec(
        experimentSchemaVersion=spec.experimentSchemaVersion,
        name=new_name,
        description=spec.description,
        logicalSources=new_sources,
        logicalPlaybackGroups=new_groups,
        logicalTransforms=new_transforms,
        panes=new_panes,
        layout=remapped_layout if isinstance(remapped_layout, dict) else {},
    )


class ExperimentStore:
    """Atomic SQLite persistence for logical visualization experiments."""

    def __init__(
        self, database: Path, capture_store: CaptureStore | None = None
    ) -> None:
        self.database = database
        self._capture_store = capture_store
        database.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(database)) as connection, connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS visualization_experiments ("
                "id TEXT PRIMARY KEY, "
                "name TEXT NOT NULL, "
                "schema_version INTEGER NOT NULL, "
                "created_at TEXT NOT NULL, "
                "updated_at TEXT NOT NULL, "
                "spec_json TEXT NOT NULL)"
            )

    def list(self) -> list[ExperimentSummary]:
        with closing(sqlite3.connect(self.database)) as connection:
            rows = connection.execute(
                "SELECT id, name, schema_version, created_at, updated_at, spec_json "
                "FROM visualization_experiments ORDER BY updated_at DESC, rowid DESC"
            ).fetchall()
        summaries: list[ExperimentSummary] = []
        for exp_id, name, schema_version, created_at, updated_at, spec_json in rows:
            raw = json.loads(spec_json)
            description = (
                str(raw.get("description", "")) if isinstance(raw, dict) else ""
            )
            panes = raw.get("panes", []) if isinstance(raw, dict) else []
            pane_count = len(panes) if isinstance(panes, list) else 0
            summaries.append(
                ExperimentSummary(
                    id=exp_id,
                    name=name,
                    description=description,
                    experimentSchemaVersion=schema_version,
                    paneCount=pane_count,
                    createdAt=created_at,
                    updatedAt=updated_at,
                )
            )
        return summaries

    def create(self, spec: ExperimentSpec) -> ExperimentRecord:
        if spec.experimentSchemaVersion > EXPERIMENT_SCHEMA_VERSION:
            raise ExperimentValidationError(
                f"Unsupported experimentSchemaVersion {spec.experimentSchemaVersion}."
            )
        validate_experiment_graph(spec)
        exp_id = uuid4().hex
        now = datetime.now(UTC).isoformat()
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.execute(
                "INSERT INTO visualization_experiments "
                "(id, name, schema_version, created_at, updated_at, spec_json) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (
                    exp_id,
                    spec.name,
                    spec.experimentSchemaVersion,
                    now,
                    now,
                    spec.model_dump_json(),
                ),
            )
        return self._annotate_record(exp_id, now, now, spec)

    def get(self, experiment_id: str) -> ExperimentRecord:
        with closing(sqlite3.connect(self.database)) as connection:
            row = connection.execute(
                "SELECT id, schema_version, created_at, updated_at, spec_json "
                "FROM visualization_experiments WHERE id=?",
                (experiment_id,),
            ).fetchone()
        if row is None:
            raise ExperimentNotFoundError(f"Unknown experiment {experiment_id!r}.")
        exp_id, schema_version, created_at, updated_at, spec_json = row
        if schema_version > EXPERIMENT_SCHEMA_VERSION:
            raw_obj = json.loads(spec_json)
            parsed_spec: ExperimentSpec | None = None
            try:
                parsed_spec = ExperimentSpec.model_validate(raw_obj)
            except ValidationError:
                parsed_spec = None
            return ExperimentRecord(
                id=exp_id,
                createdAt=created_at,
                updatedAt=updated_at,
                spec=parsed_spec,
                rawSpec=raw_obj if isinstance(raw_obj, dict) else None,
                unsupportedSchemaVersion=True,
            )
        spec = ExperimentSpec.model_validate_json(spec_json)
        return self._annotate_record(exp_id, created_at, updated_at, spec)

    def export_raw(self, experiment_id: str) -> tuple[str, dict[str, object]]:
        """Return portable JSON payload for GET /export, including newer schemas."""
        record = self.get(experiment_id)
        if record.rawSpec is not None:
            return record.id, record.rawSpec
        if record.spec is not None:
            return record.id, record.spec.model_dump(mode="json")
        raise ExperimentNotFoundError(f"Experiment {experiment_id!r} has no payload.")

    def update(self, experiment_id: str, spec: ExperimentSpec) -> ExperimentRecord:
        existing = self.get(experiment_id)
        if existing.unsupportedSchemaVersion:
            raise ExperimentVersionConflictError(
                "Cannot overwrite an experiment saved with a newer schema version."
            )
        if spec.experimentSchemaVersion > EXPERIMENT_SCHEMA_VERSION:
            raise ExperimentVersionConflictError(
                f"Unsupported schema version {spec.experimentSchemaVersion}."
            )
        validate_experiment_graph(spec)
        now = datetime.now(UTC).isoformat()
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.execute(
                "UPDATE visualization_experiments "
                "SET name=?, schema_version=?, updated_at=?, spec_json=? WHERE id=?",
                (
                    spec.name,
                    spec.experimentSchemaVersion,
                    now,
                    spec.model_dump_json(),
                    experiment_id,
                ),
            )
        return self._annotate_record(experiment_id, existing.createdAt, now, spec)

    def duplicate(
        self, experiment_id: str, *, new_name: str | None = None
    ) -> ExperimentRecord:
        existing = self.get(experiment_id)
        if existing.unsupportedSchemaVersion or existing.spec is None:
            raise ExperimentVersionConflictError(
                "Cannot duplicate an experiment with an unsupported schema version."
            )
        target_name = new_name or f"{existing.spec.name} (Copy)"
        cloned = remap_experiment_ids(existing.spec, target_name)
        return self.create(cloned)

    def delete(self, experiment_id: str) -> None:
        with closing(sqlite3.connect(self.database)) as connection, connection:
            cursor = connection.execute(
                "DELETE FROM visualization_experiments WHERE id=?",
                (experiment_id,),
            )
            if cursor.rowcount == 0:
                raise ExperimentNotFoundError(f"Unknown experiment {experiment_id!r}.")

    def _annotate_record(
        self,
        experiment_id: str,
        created_at: str,
        updated_at: str,
        spec: ExperimentSpec,
    ) -> ExperimentRecord:
        missing_captures: list[str] = []
        drift_warnings: list[MarkerDriftWarning] = []
        if self._capture_store is not None:
            for src in spec.logicalSources:
                if src.kind != "capture" or src.captureId is None:
                    continue
                capture = self._capture_store.get(src.captureId)
                if capture is None:
                    if src.captureId not in missing_captures:
                        missing_captures.append(src.captureId)
                    continue
                if src.markerRangeId and src.markerRevisionSnapshot is not None:
                    markers = self._capture_store.markers(src.captureId)
                    matching = [
                        m for m in markers if src.markerRangeId in {m.range_id, m.id}
                    ]
                    current_rev = max((m.revision for m in matching), default=None)
                    if current_rev != src.markerRevisionSnapshot:
                        drift_warnings.append(
                            MarkerDriftWarning(
                                logicalSourceId=src.logicalId,
                                captureId=src.captureId,
                                markerRangeId=src.markerRangeId,
                                savedRevision=src.markerRevisionSnapshot,
                                currentRevision=current_rev,
                            )
                        )
        return ExperimentRecord(
            id=experiment_id,
            createdAt=created_at,
            updatedAt=updated_at,
            spec=spec,
            missingCaptureIds=tuple(missing_captures),
            markerDriftWarnings=tuple(drift_warnings),
            unsupportedSchemaVersion=(
                spec.experimentSchemaVersion > EXPERIMENT_SCHEMA_VERSION
            ),
        )
