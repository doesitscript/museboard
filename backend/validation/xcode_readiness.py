"""Read-only Xcode component inventory; no installation or global selection."""

import json
import os
import subprocess
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path
from typing import TypedDict
from zoneinfo import ZoneInfo

APP = Path("/Applications/Xcode_14.2.app")


class Assessment(TypedDict):
    full_ide_verified: bool
    cli_components_verified: bool
    scoped_tool_lookup_ready: bool
    missing_resources: list[str]


def assess(
    *,
    bundle_signature_ok: bool,
    components_ok: bool,
    manifest_exists: bool,
    resolver_exists: bool,
    lookup_ok: bool,
) -> Assessment:
    missing = []
    if not manifest_exists:
        missing.append("CodeResources")
    if not resolver_exists:
        missing.append("libxcrun.dylib")
    return {
        "full_ide_verified": bundle_signature_ok and manifest_exists and components_ok,
        "cli_components_verified": components_ok,
        "scoped_tool_lookup_ready": components_ok and resolver_exists and lookup_ok,
        "missing_resources": missing,
    }


@dataclass(frozen=True)
class Probe:
    command: tuple[str, ...]
    exit_code: int
    stdout: str
    stderr: str


def probe(*command: str, environment: dict[str, str] | None = None) -> Probe:
    try:
        result = subprocess.run(  # noqa: S603 -- fixed read-only tool probes, no shell.
            command,
            env=environment,
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        return Probe(
            command, result.returncode, result.stdout.strip(), result.stderr.strip()
        )
    except OSError:
        return Probe(command, -1, "", "Tool could not be started.")
    except subprocess.TimeoutExpired:
        return Probe(command, -2, "", "Probe timed out; readiness is unverified.")


def collect() -> dict[str, object]:
    developer = APP / "Contents/Developer"
    components = {
        "xcodebuild": developer / "usr/bin/xcodebuild",
        "swift": developer / "Toolchains/XcodeDefault.xctoolchain/usr/bin/swift",
        "XCTest": developer
        / "Platforms/MacOSX.platform/Developer/Library/Frameworks/XCTest.framework",
        "xctest_runner": developer / "usr/bin/xctest",
    }
    signatures = {
        name: probe("/usr/bin/codesign", "--verify", "--strict", str(path))
        for name, path in components.items()
    }
    bundle = probe("/usr/bin/codesign", "--verify", "--deep", "--strict", str(APP))
    lookup = probe(
        "/usr/bin/xcrun",
        "--find",
        "swift",
        environment=dict(os.environ, DEVELOPER_DIR=str(developer)),
    )
    selected = probe("/usr/bin/xcode-select", "--print-path")
    assessment = assess(
        bundle_signature_ok=bundle.exit_code == 0,
        components_ok=all(item.exit_code == 0 for item in signatures.values()),
        manifest_exists=(APP / "Contents/_CodeSignature/CodeResources").is_file(),
        resolver_exists=(developer / "usr/lib/libxcrun.dylib").is_file(),
        lookup_ok=lookup.exit_code == 0,
    )
    return {
        "checked_at": datetime.now(ZoneInfo("America/Chicago")).isoformat(),
        "assessment": assessment,
        "component_signatures": {
            name: asdict(item) for name, item in signatures.items()
        },
        "bundle_signature": asdict(bundle),
        "scoped_lookup": asdict(lookup),
        "selected_developer_directory": asdict(selected),
        "other_tools": {
            name: asdict(probe(name, "--version"))
            for name in ("node", "npm", "uv", "git")
        },
        "note": (
            "Component verification alone does not establish license, first-launch "
            "or full toolchain readiness. Run nvm use before project Node commands."
        ),
    }


if __name__ == "__main__":
    print(json.dumps(collect(), indent=2))
