#!/usr/bin/env bash
# Optional upstream CLI experiment. This does not alter MuseBoard's locked worker.
set -euo pipefail
experiment_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$experiment_root"
case "${MUSEBOARD_OPENMUSE_VARIANT:-baseline}" in
  baseline) unset PYTHONPATH ;;
  reconnect)
    experiment_source="$experiment_root/.work/diagnostics/OpenMuse-reconnect"
    if [[ "$(git -C "$experiment_source" rev-parse HEAD)" != "411271d397ff9f3637ed1ad43dfee18773a172e2" ]]; then
      echo 'Expected reviewed PR25 checkout; see experiment README.' >&2
      exit 1
    fi
    export PYTHONPATH="$experiment_source"
    ;;
  *) echo 'MUSEBOARD_OPENMUSE_VARIANT must be baseline or reconnect.' >&2; exit 2 ;;
esac
exec uv run python -c 'from OpenMuse.cli import main; raise SystemExit(main())' "$@"
