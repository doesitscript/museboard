"""Loopback-only Playwright backend with scripted hardware and private storage."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import uvicorn
from fastapi import FastAPI

from backend.labs.api import create_app
from backend.labs.models import LabCase, LabRoots
from backend.labs.platforms.base import HostInfo, PreflightResult
from backend.labs.platforms.build import BuildResult
from backend.labs.prepare import PreparedLab
from backend.labs.protocol import Device
from backend.labs.runtime import NativeReadiness
from backend.labs.service import PROJECT_ROOT, NativeUnavailable
from backend.tests.labs.session_fixtures import (
    CASE_ID,
    CONNECTED,
    DEVICE_ID,
    DISCONNECTED,
    EEG,
    ScriptedAdapter,
)


class BrowserFixtureAdapter(ScriptedAdapter):
    async def scan(self) -> list[Device]:
        return [
            Device(id=DEVICE_ID, name="Fixture Muse"),
            Device(id="fixture-drop", name="Fixture Muse dropout scenario"),
        ]

    async def events(self, device_id):
        if device_id == "fixture-drop":
            self.messages = (
                CONNECTED.replace(DEVICE_ID, device_id),
                EEG,
                '{"type":"error","message":"OpenMuse Bluetooth connection was lost."}',
            )
            self.transport = "openmuse"
            self.idle = False
            self.after_idle = None
        async for event in super().events(device_id):
            yield event


def scripted_adapter(case: LabCase) -> ScriptedAdapter:
    if case.id != CASE_ID:
        raise NativeUnavailable("Scripted hardware is unavailable for this release.")
    return BrowserFixtureAdapter(CONNECTED, EEG, idle=True, after_idle=DISCONNECTED)


def fixture_preflight(
    case: LabCase, *, host: HostInfo | None = None, headband_model: str | None = None
) -> PreflightResult:
    host = host or HostInfo("Darwin", "arm64", headband_model=headband_model)
    if case.id == CASE_ID:
        return PreflightResult("ready", (), host)
    return PreflightResult(
        "blocked", ("Fixture host does not support this release.",), host
    )


def fixture_prepare(case: LabCase, roots: LabRoots) -> PreparedLab:
    return PreparedLab(
        roots.work_root,
        case.project_relative_path,
        case.framework_relative_path,
        case.archive_sha256,
    )


def fixture_build(
    _case: LabCase, prepared: PreparedLab, *, artifact_dir: Path
) -> BuildResult:
    output = prepared.root / artifact_dir.name
    output.mkdir()
    log = output / "sample-build.log"
    log.write_text("Fixture compiler error.\n")
    return BuildResult("failed", "Fixture sample build failed.", log_path=str(log))


def main() -> None:
    output = PROJECT_ROOT / ".artifacts/e2e"
    output.mkdir(parents=True, exist_ok=True)
    workspace = TemporaryDirectory(dir=output)
    with workspace as temporary:
        root = Path(temporary)
        app = create_app(
            database=root / "test.sqlite", adapter_factory=scripted_adapter
        )
        service_lifespan = app.router.lifespan_context

        @asynccontextmanager
        async def fixture_lifespan(application: FastAPI) -> AsyncIterator[None]:
            try:
                async with service_lifespan(application):
                    yield
            finally:
                # Uvicorn re-raises SIGTERM after lifespan cleanup completes.
                workspace.cleanup()

        app.router.lifespan_context = fixture_lifespan
        # Substitute only the native boundaries. API routing, events, lifecycle,
        # result handling and SQLite remain the production implementations.
        with (
            patch.dict(
                "os.environ",
                {"MUSEBOARD_SDK_ROOT": str(root), "MUSEBOARD_WORK_ROOT": str(root)},
            ),
            patch(
                "backend.labs.service.probe_host",
                return_value=HostInfo("Darwin", "arm64"),
            ),
            patch("backend.labs.service.preflight", side_effect=fixture_preflight),
            patch(
                "backend.labs.service.acquisition_preflight",
                side_effect=lambda case, **_kwargs: NativeReadiness(
                    "ready" if case.id == CASE_ID else "blocked",
                    ()
                    if case.id == CASE_ID
                    else ("Fixture host does not support this release.",),
                    "scripted",
                ),
            ),
            patch("backend.labs.service.prepare", side_effect=fixture_prepare),
            patch("backend.labs.service.build_sample", side_effect=fixture_build),
        ):
            uvicorn.run(app, host="127.0.0.1", port=8001, ws="websockets-sansio")


if __name__ == "__main__":
    main()
