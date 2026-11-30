"""A finished replay may close before the parallel receive task gets a turn."""

import asyncio
from pathlib import Path

from starlette.types import Message
from starlette.websockets import WebSocket

from backend.acquisition.api import _stream_events
from backend.acquisition.service import AcquisitionService
from backend.acquisition.store import RunStore


def test_finished_replay_and_receive_race_closes_without_server_exception(
    tmp_path: Path,
):
    async def exercise():
        sent: list[Message] = []

        async def receive() -> Message:
            return {"type": "websocket.connect"}

        async def send(message: Message) -> None:
            sent.append(message)

        socket = WebSocket({"type": "websocket"}, receive, send)
        await socket.accept()
        service = AcquisitionService(RunStore(tmp_path / "fixture.sqlite"))
        # No in-memory session: the valid historical replay is immediately empty.
        await _stream_events(socket, service, "historical-run")
        assert [frame["type"] for frame in sent] == [
            "websocket.accept",
            "websocket.close",
        ]

    asyncio.run(exercise())
