# Optional OpenMuse reconnect experiment

Source: [closed, unmerged PR25](https://github.com/DominiqueMakowski/OpenMuse/pull/25),
head `411271d397ff9f3637ed1ad43dfee18773a172e2`; base is our production pin
`a9be252188321e269537eabf609bc207be293f8c`. This is a separate upstream CLI
experiment, **not an alternate dashboard transport** or a production dependency
upgrade. No personal EEG fixtures were imported.

## Review outcome

The proposal wraps the upstream LSL stream with optional retry. Its normal-exit
`return` was commented out: our check failed because an ordinary successful
completion started another stream. The retained `normal-exit.patch` fixes that
one issue in the ignored experimental checkout; five retry-control checks then
passed (normal completion, disabled, retry recovery, exhausted attempts and
cancellation). These checks extract only the reviewed wrapper AST and replace
its acquisition operation; they do not open Bluetooth or certify the full client.

Additional potential blockers, not solved by that patch:

- Underlying `_stream_async` breaks normally when BLE disconnects; with the
  restored return, that path exits instead of retrying. The failure/normal-stop
  contract needs a deliberate redesign and tests, not another unconditional loop.
- The upstream stream references `client.name`; a fresh probe confirms our
  installed Bleak class exposes it, so this is not an identified missing-property
  blocker. Full stream compatibility still needs an actual integration check;
  passing CLI help does not establish it.
- Retrying restarts the requested duration and creates new LSL streams/clocks.
  Define a total deadline and segment/gap metadata before combining recordings.
- Startup failures, cancellation during backoff, notification cleanup, resources
  and physical-device power-off need tests. Reconnect cannot turn an off Muse on.
- The EEG/HRV [issue26](https://github.com/DominiqueMakowski/OpenMuse/issues/26)
  is a separate open proposal, not this branch; review its offline-filter and
  signal/beat-validation assumptions before adopting code. Licensing of borrowed
  implementation must be resolved before redistribution; this folder retains
  our check, a minimal corrective patch and source URLs rather than a full fork.

## Reproduce the isolated checkout

From the MuseBoard root, on a fresh machine only:

```bash
mkdir -p .work/diagnostics
git clone https://github.com/DominiqueMakowski/OpenMuse.git .work/diagnostics/OpenMuse
git -C .work/diagnostics/OpenMuse fetch origin pull/25/head:refs/remotes/origin/pr-25
git -C .work/diagnostics/OpenMuse worktree add --detach ../OpenMuse-reconnect 411271d397ff9f3637ed1ad43dfee18773a172e2
git -C .work/diagnostics/OpenMuse-reconnect apply ../../../lab/experiments/openmuse-reconnect/normal-exit.patch
uv run python lab/experiments/openmuse-reconnect/check_retry.py .work/diagnostics/OpenMuse-reconnect/OpenMuse/stream.py
```

The checkout and local correction already exist on this Mac; do not repeat
`worktree add` or `apply` against that existing state. The baseline installed
package, root lockfiles and MuseBoard Git history are unaffected.

## Explicit side-by-side selection

```bash
# Baseline installed upstream CLI; no hardware access for help.
MUSEBOARD_OPENMUSE_VARIANT=baseline lab/experiments/openmuse-reconnect/run.sh stream --help
# Isolated PR25 CLI; exposes --auto-reconnect and retry options.
MUSEBOARD_OPENMUSE_VARIANT=reconnect lab/experiments/openmuse-reconnect/run.sh stream --help
```

This environment flag selects only this experiment. Normal `npm run dev` keeps
our pinned worker and explicit recovery. Full experimental hardware streaming
is **not validated** and has the blockers above. Non-help operations now require
`--allow-hardware` and share the dashboard's hardware lock; an existing owner
rejects the experiment. The user has deferred live tests while the headband is off.
Do not present it as a keepalive fix or a second working production transport.
Undo the experiment by ceasing its use; the default product path is unchanged.


## Launcher provenance and review guard

The first-party `backend/validation/experiments.py` launcher now verifies the
upstream commit **and every reviewed Python source file plus pyproject.toml**
against [source-manifest.json](source-manifest.json), including our minimal fix.
Extra/changed Python files are rejected. Review/test changes before updating this
manifest; do not disable it just to run a different branch.

Its shared lease lives in `backend/labs/platforms/hardware_lease.py`, extracted
from our existing NativeAdapter rather than copied from the upstream project.
Per-profile output directories are `.work/experiments/baseline/` and
`.work/experiments/reconnect/`. They are ignored; the product lockfile and default
worker remain unchanged. [Individual run commands](../README.md).

Future hardware command template (not executed; TODO N18 live validation):

```bash
MUSEBOARD_OPENMUSE_VARIANT=reconnect lab/experiments/openmuse-reconnect/run.sh --allow-hardware stream --address '<device identifier>' --auto-reconnect
```

This upstream CLI is a distinct diagnostic path. Its recordings are not automatically
imported into MuseBoard's capture database, and its retry gaps are not yet corrected.
