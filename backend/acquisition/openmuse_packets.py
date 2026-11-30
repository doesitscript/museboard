"""Validate the upstream decoder boundary and select primary EEG channels.

Capability: Athena acquisition. First-party validation/channel/time wrapper
around the pinned OpenMuse parser; its decoded values are not contact scores.
Upstream: https://github.com/DominiqueMakowski/OpenMuse
Revision: a9be252188321e269537eabf609bc207be293f8c.
Related: openmuse_client.py, openmuse_session.py and protocol.py.
Replacement boundary and run checks: docs/CAPABILITY-MAP.md#athena-acquisition.
"""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

import numpy as np
from numpy.typing import NDArray
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from backend.acquisition.protocol import ProtocolError


class _Block(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)

    data: NDArray[np.float64]
    n_samples: int = Field(gt=0, le=256)
    n_channels: Literal[4, 8]


class _Decoded(BaseModel):
    eeg: list[_Block] = Field(alias="EEG", max_length=256)


@dataclass(frozen=True)
class Sample:
    timestamp_us: int
    values: tuple[float, ...]


class PacketDecoder:
    """Convert decoded Athena blocks into explicitly sample-relative EEG."""

    def __init__(self, parse: Callable[[str], object]) -> None:
        self.parse = parse
        self._samples = 0

    def feed(self, characteristic: str, payload: bytes) -> list[Sample]:
        message = f"{datetime.now(UTC).isoformat()}\t{characteristic}\t{payload.hex()}"
        try:
            blocks = _Decoded.model_validate(self.parse(message)).eeg
            for block in blocks:
                if block.data.shape != (block.n_samples, block.n_channels):
                    raise ValueError("shape")
                if not np.isfinite(block.data).all():
                    raise ValueError("nonfinite")
            samples = []
            for block in blocks:
                for row in block.data:
                    samples.append(
                        Sample(
                            self._samples * 1_000_000 // 256,
                            tuple(float(value) for value in row[:4]),
                        )
                    )
                    self._samples += 1
            return samples
        except (ValidationError, ValueError, TypeError, IndexError) as error:
            # Upstream decoder errors may contain signal values; do not echo them.
            raise ProtocolError("Invalid OpenMuse EEG packet") from error
