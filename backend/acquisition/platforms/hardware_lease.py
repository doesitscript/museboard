"""Shared process-level hardware ownership for workers and explicit experiments.

First-party code extracted from NativeAdapter in macos_native.py; both paths now
use this one lease so an experiment cannot compete with the dashboard for Muse.
"""

import fcntl
import os
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from backend.acquisition.protocol import ProtocolError


def claim_hardware(path: Path) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor = os.open(path, os.O_CREAT | os.O_RDWR, 0o600)
    try:
        fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError as error:
        os.close(descriptor)
        if isinstance(error, BlockingIOError):
            raise ProtocolError(
                "Another process owns the native hardware lease."
            ) from error
        raise ProtocolError(
            "The native hardware lease could not be acquired."
        ) from error
    return descriptor


def release_hardware(descriptor: int) -> None:
    # Never unlink the lock file: that could introduce a second lock inode.
    fcntl.flock(descriptor, fcntl.LOCK_UN)
    os.close(descriptor)


@contextmanager
def hardware_lease(path: Path) -> Iterator[int]:
    descriptor = claim_hardware(path)
    try:
        yield descriptor
    finally:
        release_hardware(descriptor)
