"""Worker protocol tests replace acquisition, never start a real BLE scan."""

import asyncio
import os
from unittest.mock import patch

import pytest

from backend.acquisition import openmuse_worker as worker
from backend.acquisition.protocol import ProtocolError


class Controls:
    def __init__(self):
        self.stop = asyncio.Event()
        self.invalid = False
        self.closed = False

    def start(self):
        pass

    def close(self):
        self.closed = True


def test_worker_sanitizes_unexpected_errors_and_cleans_up(monkeypatch):
    async def exercise():
        read, write = os.pipe()
        output = worker.Output("8.0.5", write)
        controls = Controls()

        async def failure(*_args):
            raise RuntimeError("private signal payload must never escape")

        monkeypatch.setattr(worker, "Controls", lambda: controls)
        monkeypatch.setattr(worker, "Output", lambda _: output)
        monkeypatch.setattr(worker, "operation", failure)
        try:
            assert await worker.run(worker.Arguments("8.0.5", "scan", 1, None)) == 1
            message = os.read(read, 4096)
            assert b"acquisition failed" in message
            assert b"private" not in message
            assert controls.closed
        finally:
            os.close(read)
            os.close(write)

    asyncio.run(exercise())


def test_worker_keeps_expected_protocol_failure_actionable(monkeypatch):
    async def exercise():
        read, write = os.pipe()
        output = worker.Output("8.0.5", write)

        async def failure(*_args):
            raise ProtocolError("Required Athena characteristics missing.")

        monkeypatch.setattr(worker, "Controls", Controls)
        monkeypatch.setattr(worker, "Output", lambda _: output)
        monkeypatch.setattr(worker, "operation", failure)
        try:
            assert await worker.run(worker.Arguments("8.0.5", "scan", 1, None)) == 1
            assert b"Athena characteristics" in os.read(read, 4096)
        finally:
            os.close(read)
            os.close(write)

    asyncio.run(exercise())


def test_worker_argument_contract_preserves_sample_context():
    with patch(
        "sys.argv", ["worker", "--sdk-version", "8.0.5", "scan", "--seconds", "1"]
    ):
        assert worker.arguments() == worker.Arguments("8.0.5", "scan", 1, None)


def test_invalid_control_before_start_is_a_failure_not_a_clean_noop():
    async def exercise():
        controls = worker.Controls()
        controls.invalid = True
        controls.stop.set()
        read, write = os.pipe()
        try:
            with pytest.raises(ProtocolError, match="Invalid acquisition control"):
                await worker.operation(
                    worker.Arguments("8.0.5", "scan", 1, None),
                    controls,
                    worker.Output("8.0.5", write),
                )
        finally:
            os.close(read)
            os.close(write)

    asyncio.run(exercise())
