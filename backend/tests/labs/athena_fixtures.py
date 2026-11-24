"""First-party synthetic notifications; never a captured personal EEG record.

Header/packing inputs follow the pinned OpenMuse decoder contract. The fixture
is independent of its encoder/decoder so wire-level assertions are meaningful.
"""

import struct

RAW_VALUES = (0, 8191, 8192, 16383, 10, 20, 30, 40, 100, 200, 300, 400, 50, 60, 70, 80)


def eeg_notification(*, tag: int = 0x12, index: int = 7) -> bytes:
    packed = sum(value << (14 * position) for position, value in enumerate(RAW_VALUES))
    payload = packed.to_bytes(28, "little")
    header = bytearray(14)
    header[0] = len(header) + len(payload)
    header[1] = index
    struct.pack_into("<I", header, 2, 256_000)
    header[9] = tag
    return bytes(header) + payload
