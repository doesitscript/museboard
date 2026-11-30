"""Test upstream PR25's retry wrapper without importing BLE, LSL or personal data.

Reads only its reviewed wrapper AST from an explicitly supplied checkout.
This tests retry control flow, not a physical connection or the whole stream.
"""

import argparse
import ast
import asyncio
from pathlib import Path
from typing import Optional, TextIO


def wrapper(source: Path, operation):
    tree = ast.parse(source.read_text())
    node = next(
        item
        for item in tree.body
        if isinstance(item, ast.AsyncFunctionDef)
        and item.name == "_stream_async_with_reconnect"
    )
    namespace = {
        "asyncio": asyncio,
        "Optional": Optional,
        "TextIO": TextIO,
        "List": list,
        "_stream_async": operation,
    }
    exec(compile(ast.Module(body=[node], type_ignores=[]), str(source), "exec"), namespace)
    return namespace[node.name]


async def check(source: Path, scenario: str):
    calls = 0

    async def operation(*_args):
        nonlocal calls
        calls += 1
        if scenario == "normal" and calls > 1:
            raise RuntimeError("A normal completion started another stream.")
        if scenario in {"exhausted", "retry"} and calls <= 2:
            raise OSError("Synthetic radio failure")
        if scenario == "cancel":
            raise asyncio.CancelledError

    retry = wrapper(source, operation)
    args = ("synthetic", "p1041", 1, None, False, "windowed", None)
    if scenario == "exhausted":
        try:
            await retry(*args, True, 2, 0)
        except OSError:
            assert calls == 2
        else:
            raise AssertionError("Exhausted attempts did not fail.")
    elif scenario == "cancel":
        try:
            await retry(*args, True, 3, 0)
        except asyncio.CancelledError:
            assert calls == 1
        else:
            raise AssertionError("Cancellation was swallowed.")
    else:
        await asyncio.wait_for(retry(*args, scenario != "disabled", 3, 0), 1)
        assert calls == (3 if scenario == "retry" else 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    for scenario in ("normal", "disabled", "retry", "exhausted", "cancel"):
        asyncio.run(check(args.source, scenario))
        print(f"PASS: retry wrapper / {scenario}")


if __name__ == "__main__":
    main()
