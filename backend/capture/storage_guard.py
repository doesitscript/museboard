"""Private local storage root safeguards for all DOE-89 capture and analysis files.

Capability: activity capture / DOE-89 privacy (`CAPTURE-AND-PRIVACY-CONTRACT.md` §2.6).
Shared by CaptureManager, TelemetryStreamWriter, telemetry_readers, and
telemetry_review to prevent writing personal telemetry into tracked trees,
non-ignored repository folders, symlinked paths, or `MUSEBOARD_SDK_ROOT`.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

from backend.capture.models import CaptureError

ALLOWED_REPO_LOCAL_ROOTS = frozenset({"recordings", ".artifacts", ".work", "data"})
TRACKED_REPO_TOP_DIRS = frozenset(
    {
        ".git",
        "backend",
        "config",
        "docs",
        "e2e",
        "experiments",
        "frontend",
        "native",
    }
)
_DARWIN_SYSTEM_ALIASES = frozenset(
    {Path(os.sep, "var"), Path(os.sep, "tmp"), Path(os.sep, "etc")}
)


def _check_no_user_symlink_ancestors(path: Path) -> None:
    """Reject any symlink component along `path` except macOS OS root aliases."""
    expanded = path.expanduser()
    abs_path = Path(os.path.abspath(expanded))
    cursor = Path(abs_path.anchor) if abs_path.anchor else Path()
    for part in abs_path.parts[1:] if abs_path.anchor else abs_path.parts:
        cursor = cursor / part
        if cursor.is_symlink():
            if sys.platform == "darwin" and cursor in _DARWIN_SYSTEM_ALIASES:
                continue
            raise CaptureError("Private recording root cannot traverse symlinks.")


_ROOT_PROBE_NAMES = (
    "__museboard_private_probe__.ndjson",
    "__museboard_private_probe__.json",
    "__museboard_private_probe__.tmp",
)


def _check_git_dest_ignored_and_untracked(
    rel_posix: str,
    resolved_project: Path,
    *,
    is_dir_probe: bool,
) -> None:
    """Reject tracked descendants or non-ignored/negated Git paths."""
    rel = Path(rel_posix)
    if rel.parts[0] in TRACKED_REPO_TOP_DIRS:
        raise CaptureError(
            "Private recording root must stay outside tracked or non-ignored "
            "repository folders."
        )
    git_bin = shutil.which("git")
    if not (resolved_project / ".git").exists() or git_bin is None:
        if rel.parts[0] not in ALLOWED_REPO_LOCAL_ROOTS:
            raise CaptureError(
                "Private recording root must stay outside tracked or non-ignored "
                "repository folders."
            )
        return
    tracked = subprocess.run(  # noqa: S603
        [git_bin, "-C", str(resolved_project), "ls-files", "--", rel_posix],
        capture_output=True,
        text=True,
        check=False,
    )
    if tracked.returncode != 0 or tracked.stdout.strip():
        raise CaptureError(
            "Private recording path cannot point to tracked repository files."
        )
    probes = (
        [f"{rel_posix}/{name}" for name in _ROOT_PROBE_NAMES]
        if is_dir_probe
        else [rel_posix]
    )
    for probe in probes:
        ignored = subprocess.run(  # noqa: S603
            [
                git_bin,
                "-C",
                str(resolved_project),
                "check-ignore",
                "-q",
                "--no-index",
                "--",
                probe,
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        if ignored.returncode != 0:
            raise CaptureError(
                "Private recording path must stay outside tracked or non-ignored "
                "repository folders."
            )


def validate_private_storage_root(root: Path, project_root: Path) -> Path:
    """Validate that `root` is a safe, non-symlink private output root."""
    if root.is_symlink():
        raise CaptureError("Private recording root cannot be a symlink.")
    _check_no_user_symlink_ancestors(root)

    resolved_project = project_root.resolve()
    resolved_root = root.expanduser().resolve()

    if resolved_root == resolved_project or resolved_root.is_relative_to(
        resolved_project
    ):
        rel = resolved_root.relative_to(resolved_project)
        if not rel.parts:
            raise CaptureError("Private recording root cannot be the repository root.")
        _check_git_dest_ignored_and_untracked(
            rel.as_posix().rstrip("/"),
            resolved_project,
            is_dir_probe=True,
        )

    sdk_root_env = os.environ.get("MUSEBOARD_SDK_ROOT", "").strip()
    if sdk_root_env:
        sdk_root = Path(sdk_root_env).expanduser().resolve()
        if resolved_root == sdk_root or resolved_root.is_relative_to(sdk_root):
            raise CaptureError(
                "Private recording root cannot overlap MUSEBOARD_SDK_ROOT."
            )

    return resolved_root


def validate_private_output_path(root: Path, target: Path, project_root: Path) -> Path:
    """Validate an exact private destination file path prior to creation/write."""
    resolved_root = validate_private_storage_root(root, project_root)
    ensure_no_symlink_in_subtree(root, target)
    _check_no_user_symlink_ancestors(target)
    if target.is_symlink():
        raise CaptureError("Private recording target cannot be a symlink.")
    resolved_project = project_root.resolve()
    expanded_target = target.expanduser()
    resolved_target = expanded_target.parent.resolve() / expanded_target.name
    if resolved_target != resolved_root and not resolved_target.is_relative_to(
        resolved_root
    ):
        raise CaptureError("Recording target escapes private storage root.")
    if resolved_target.is_relative_to(resolved_project):
        rel = resolved_target.relative_to(resolved_project)
        if not rel.parts:
            raise CaptureError("Private recording path cannot be the repository root.")
        _check_git_dest_ignored_and_untracked(
            rel.as_posix(),
            resolved_project,
            is_dir_probe=False,
        )
    sdk_root_env = os.environ.get("MUSEBOARD_SDK_ROOT", "").strip()
    if sdk_root_env:
        sdk_root = Path(sdk_root_env).expanduser().resolve()
        if resolved_target == sdk_root or resolved_target.is_relative_to(sdk_root):
            raise CaptureError(
                "Private recording target cannot overlap MUSEBOARD_SDK_ROOT."
            )
    return resolved_target


def ensure_no_symlink_in_subtree(root: Path, target: Path) -> None:
    """Reject symlinks on `root` ancestors or any component from `root` to `target`."""
    _check_no_user_symlink_ancestors(root)
    if root.is_symlink():
        raise CaptureError("Private recording path cannot use a symlink root.")
    try:
        rel = target.relative_to(root)
    except ValueError as error:
        raise CaptureError("Recording target escapes private storage root.") from error
    cursor = root
    for part in rel.parts:
        cursor = cursor / part
        if cursor.is_symlink():
            raise CaptureError("Recording target cannot traverse or write a symlink.")
