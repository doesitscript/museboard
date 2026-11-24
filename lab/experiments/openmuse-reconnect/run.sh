#!/usr/bin/env bash
# Explicit experiment selection; default dashboard dependencies remain pinned.
set -euo pipefail
experiment_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$experiment_root"
exec uv run python -m backend.validation.experiments "$@"
