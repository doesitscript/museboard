# AI handoff: Windows PlotJuggler and MuseBoard export

Use the **colleague's Windows + WSL development machine**. The GUI and its MCP
bridge are Windows executables. Existing Bash blocks are for WSL; the exporter
can also be invoked from PowerShell when the Windows Python environment has the
project's Python 3.12 dependencies installed. Nothing here requires installing
on the Mac. Read [the research](CONTEXT7-RESEARCH.md) and the parent plan first.

The isolated adapter is implemented at `experiments/plotjuggler/export.py`.
It gets capture metadata from the loopback API, reuses `load_analysis_source`
for canonical files, and writes private CSV segments plus manifest and marker
sidecars. Synthetic tests are at `backend/tests/analysis/test_plotjuggler_export.py`.
The official PlotJuggler 4.2.1 Windows x64 portable ZIP is SHA-256 verified and
extracted under `%LOCALAPPDATA%\MuseBoard\PlotJuggler\app-4.2.1`. Its version and
help commands exit successfully. The GUI CSV Loader preview opened a synthetic
nonzero-offset file with all four channel columns. The import was not completed:
the loader defaults to row-index time, and selecting `elapsed_seconds`, plotting,
and reopening a layout still need manual Windows verification. Optional MCP and
the colleague's private capture remain unconfigured.

## 1. Establish the checkout and private dataset

Inspect Git status and the actual branch before edits. The source snapshot for
this guide is `8ce378e574ab52881ba9df3f72be4df13c6e8381` on
`DOE-83Spike_Implement_1st_Algorithm`. Preserve newer colleague changes. Do not
reset, clean, commit, push or implement the colleague's detector as setup work.

```bash
# Start in the colleague's existing MuseBoard checkout inside WSL.
git status --short --branch
git branch --show-current
git log -1 --oneline
command -v wslpath
uname -m
```

The Mac checkout's detached state was already repaired. If this separate WSL
checkout is detached too, inspect local branches and worktrees first. Switch to
the existing local branch when present. Only if absent and the remote-tracking
ref exists, use `git switch --track -c DOE-83Spike_Implement_1st_Algorithm
origin/DOE-83Spike_Implement_1st_Algorithm`. Do not overwrite a branch or force a
switch that would lose work.

Find the existing data roots from application configuration. Inspect
`backend/analysis/source.py`, `algorithms.py`, `spike_candidates.py`,
`backend/capture/manager.py`, `writer.py`, and
`frontend/src/analysis/SpikeAnalysisPanel.tsx` again. The old newest-usable /
relative-alpha draft is not this branch's current selection contract.

Select the **same capture ID the colleague is using**, with matching canonical
`samples.ndjson` SHA-256. For discovery, mirror `loadBlinkSessions`: non-recording
captures with both `single-blink` and `triple-blink` among trimmed, lowercased
marker labels or tags. One match may be selected; multiple matches require the
colleague's selected ID rather than choosing the newest. No match means missing
data or metadata, not permission to substitute a fixture. Labels establish the
selection contract, not proof that a blink was physically detected.

Use the running local API for metadata discovery when available:

```text
GET /api/sessions/current
GET /api/captures
GET /api/captures/{capture_id}
GET /api/captures/{capture_id}/markers
GET /api/analysis/algorithms
```

Check current session state before any backend edit/restart. This task needs
no acquisition, scan, connection, new recording or API reload. If the service is
not running, use the configured SQLite database read-only for discovery or start
the normal offline service only after checking for an existing owner. Never
open a second hardware session.

Git does not contain personal recordings. If the Windows machine lacks the
colleague's capture, arrange an explicitly authorized private transfer including
its canonical file and required capture/marker metadata. A bare NDJSON file
alone does not populate SQLite capture discovery. Do not improvise a database
schema, copy a live SQLite file unsafely, or put recordings in this plan folder.

## 2. Prepare native Windows PlotJuggler

Use the Windows x64 **4.2.1** installer or portable ZIP from the pinned release
in the research file. A portable extraction keeps the experiment reversible.
Installation is performed on the target Windows machine, not this research host.
Check the machine's Windows architecture first; x64 assets are not evidence of a
native Windows ARM64 build. Verify the chosen asset's published hash in Bash:

```bash
sha256sum '/mnt/c/Users/REPLACE/Downloads/PlotJuggler-4.2.1-Windows-x64-portable.zip'
```

Replace `REPLACE` with the actual Windows profile name. After installing or
extracting, set the **actual existing** `.exe` path. The installer default below
is a candidate, not a guaranteed location; portable builds use their extracted
`bin/PlotJuggler4.exe`.

```bash
export PLOTJUGGLER4='/mnt/c/Program Files/PlotJuggler4/bin/PlotJuggler4.exe'
test -f "$PLOTJUGGLER4" || exit 1
"$PLOTJUGGLER4" --version
"$PLOTJUGGLER4" --help
```

If Windows executable invocation fails, diagnose WSL interoperability and the
path before altering networking or installing a Linux copy. Record the actual
application and CSV Loader versions. Open the Windows GUI once and verify CSV
Loader availability; install it through the app's Marketplace only if absent.

## 3. Identify the colleague's stopped recording

Use the running local API for capture and marker metadata when available:
`GET /api/sessions/current`, `GET /api/captures`,
`GET /api/captures/{capture_id}`, and
`GET /api/captures/{capture_id}/markers`. Match the saved capture using both
`single-blink` and `triple-blink` marker labels, then confirm its ID and source
hash with the colleague. Never print sample bodies or signal values in agent
messages, terminal logs or research documents.

The exporter requires that explicit capture ID and reads capture/marker metadata
from `GET /api/captures/{capture_id}/manifest`, then validates the canonical
sample file through the bounded source loader. It does not initialize
`CaptureManager`, whose normal startup recovers recordings marked `recording`.
If the API is unavailable, do not open SQLite over the Windows/WSL UNC path or
copy a live database; wait for the local API to be available or report the
blocker. Never start a second hardware owner or choose a replacement.
Recordings and SQLite state are private local files and are not transferred by
Git. If the matching capture is absent, stop and report that blocker.

The exporter always processes the whole canonical capture, matching the
algorithm scaffold. It keeps both the host elapsed clock and segment-relative
sample clock, splits discontinuities into separate CSV files, preserves marker
history, and verifies the canonical file hash again before publishing. It does
not use the dashboard's long-format CSV endpoint or silently crop a range.

## 4. Run the implemented offline adapter

The isolated first-party exporter is documented in `experiments/README.md` and
the capability map. It remains independent of acquisition and the user-owned
detector, adds no root runtime dependency, and uses the existing capture bounds
and validation.

From the MuseBoard root in PowerShell, after confirming the intended capture is
stopped and the target paths are private:

```powershell
$CaptureId = 'REPLACE_WITH_VERIFIED_32_HEX_CAPTURE_ID'
$RepoPath = (Get-Location).ProviderPath.Replace('\', '/')
if ($RepoPath.StartsWith('//')) {
  $GitSafeDirectory = '%(prefix)///' + $RepoPath.TrimStart('/')
} else {
  $GitSafeDirectory = $RepoPath
}
$SourceRevision = (git -c "safe.directory=$GitSafeDirectory" rev-parse HEAD).Trim()
$DirtyFiles = git -c "safe.directory=$GitSafeDirectory" status --porcelain -- backend/analysis/source.py backend/analysis/spectral.py experiments/plotjuggler
if ($DirtyFiles) { $SourceRevision += '+working-tree' }
$OutputDir = Join-Path (Join-Path $PWD 'recordings') "$CaptureId\plotjuggler"
python -m uv run python -m experiments.plotjuggler.export `
  --capture-id $CaptureId `
  --source-revision $SourceRevision `
  --output-dir $OutputDir
```

The CLI also accepts `--api-base` and `--recordings-root`, or reads
`MUSEBOARD_API_BASE` and `MUSEBOARD_RECORDINGS_ROOT`. It does not start the API,
instantiate a recovering capture manager, stop a recording, or auto-select a
session. It refuses to overwrite an existing destination. The output folder
contains per-segment CSV and sequence files, `capture.json`, `markers.json`, and
`manifest.json`; keep the complete folder private. No signal values are printed.

Required behavior:

1. Accept an explicit capture ID and private output directory. Refuse active,
   unreadable, malformed or over-limit sources using existing validation. Keep
   the current one-million-frame/four-channel analysis bounds. No automatic
   newest-session fallback.
2. Read canonical `SampleRow` records, or stream/pivot the existing long CSV.
   For CSV, group by the complete event identity (capture ID, sequence, elapsed
   time, timestamp and timestamp source), preserving source order. Never group
   solely by a timestamp or merge channels across different events. Reject
   duplicate channel entries and inconsistent event metadata.
3. Emit one numeric channel column per event channel, preserving actual names,
   channel order and values. Discover names from source; do not assume sensor
   positions, apply unit conversion, normalize amplitude or mix channels.
4. Split continuous segments at the same source-clock/channel/arrival breaks
   used in `spectral.py`; also reject or split non-increasing display times.
   Mirror its nominal 256 Hz, microsecond rounding tolerance and host gap over
   one second. Preserve source sequence in a sidecar; its jumps alone do not
   prove physical packet loss.
5. Write separate `segment-0001.csv`, etc., with columns
   `elapsed_seconds,sample_seconds,<actual channel names>`. Keep
   `elapsed_seconds` on the original capture clock; derive `sample_seconds`
   from `(timestamp_us - first_segment_timestamp_us) / 1_000_000`. Do not
   concatenate across resets, interpolate or create zero-valued gap samples.
6. Preserve markers, `original_at_seconds`, revisions/history, tags and open
   ranges in a sidecar. Add a private manifest with capture ID/status, canonical
   SHA-256, marker snapshot hash, source revision, exporter version, frame counts,
   segment boundaries/reasons, both clock origins, channels, unit uncertainty
   and output file hashes. Enforce stable source bytes before and after export.
7. Do not bridge a gap visually by merging segment curves. If overlays would
   make disconnected segments look continuous, use separate plots/tabs or
   point rendering and explicit gap labels. Keep missing/unknown values explicit.

Run the synthetic behavior tests against the adapter: four distinguishable
channel signals survive conversion; repeated timestamps do not collapse events;
clock reset/layout change/arrival gap splits segments; marker offsets do not
shift; partial-tail and source mutation behavior matches capture validation.
The tests retain `TODO N18`. No real EEG fixture enters Git.

## 5. Make derived files visible to Windows and load them

Keep the repository and canonical source in WSL. Stage only completed derived
exports in the actual Windows user's private local application-data directory:

```bash
export PJ_WINDOWS_EXPORT_ROOT='/mnt/c/Users/REPLACE/AppData/Local/MuseBoard/PlotJuggler'
pj_windows_capture_dir="$PJ_WINDOWS_EXPORT_ROOT/$MUSEBOARD_CAPTURE_ID"
mkdir -p "$pj_windows_capture_dir"
# Run after the adapter has produced this file; copy the other segments/sidecars too.
cp -- "$pj_export_dir/segment-0001.csv" "$pj_windows_capture_dir/segment-0001.csv"
pj_csv_windows=$(wslpath -w "$pj_windows_capture_dir/segment-0001.csv")
"$PLOTJUGGLER4" --datafile "$pj_csv_windows"
```

Copy explicit generated filenames and verify their hashes after staging; avoid
glob-copying canonical recordings, SQLite or unrelated reports. Windows profile
ACLs must protect the destination; WSL `umask`/`chmod` on `/mnt/c` alone is not
proof of Windows access restrictions. Use a local, non-synced directory.

In CSV Loader, choose comma delimiter, headers enabled, **single timestamp
column = `elapsed_seconds`**, numeric seconds. Never use row-index time or let
auto-detection reinterpret these offsets as milliseconds. Plot actual channel
columns in four separate panels (or the source's actual channel count); omit
`sample_seconds` from amplitude curves. Keep source offset zero and disable
automatic reference-time subtraction; verify a known marker against the displayed
X coordinate. Test with a synthetic file starting at a nonzero offset first.

For sample-spacing/frequency work, load a separate view choosing `sample_seconds`
as the time column. This view has a **segment-relative** origin and cannot use
capture marker offsets directly. Use the manifest mapping or a separate
capture-time view. Preserve raw, unfiltered plots alongside any derivatives.

Save a reusable **unbound** `.pj4.xml` layout for the raw plots. Keep a
source-bound layout private alongside the exports. Reopen it and verify the
dataset, selected timestamp column and offsets before claiming configuration is
complete. Do not hand-author an assumed XML schema; let the installed app write it.

## 6. Optional AI control from WSL

Manual file loading above works independently. For AI automation, use the
**Windows** `.exe --mcp-bridge` over stdio, so bridge discovery and the running
GUI share Windows application-data storage. A Linux bridge would look for Linux
instances. No WSL-to-Windows HTTP port forwarding is needed for this proposed
stdio arrangement. Target-machine validation remains required.

Create this wrapper only on the target WSL machine; substitute the verified
executable path. It must write no diagnostic text to stdout, which carries MCP.

```bash
mkdir -p "$HOME/.local/bin"
cat > "$HOME/.local/bin/museboard-plotjuggler-mcp" <<'BASH'
#!/usr/bin/env bash
set -euo pipefail
pj_windows_exe='/mnt/c/Program Files/PlotJuggler4/bin/PlotJuggler4.exe'
[[ -f "$pj_windows_exe" ]] || { echo 'PlotJuggler executable missing' >&2; exit 1; }
exec "$pj_windows_exe" --mcp-bridge
BASH
chmod 700 "$HOME/.local/bin/museboard-plotjuggler-mcp"
```

In the AI client's supported stdio MCP configuration, register the wrapper's
**absolute Linux path**, no arguments. Inspect that client's installed help/config
schema before editing; merge the entry without replacing existing servers.
Use its supported scope for WSL. If the AI client itself runs on Windows instead
of inside WSL, configure the Windows executable directly rather than this wrapper.
The official agent plugin is another option, but its Unix launcher needs
`PLOTJUGGLER4` explicitly passed to the mounted Windows executable or it can fall
back to browser mode. Its README labels Windows integration untested.

Launch the Windows GUI normally, or from Bash with `"$PLOTJUGGLER4" --mcp` to
enable agent access for that run. MCP client sequence:

1. Discover tools and read the running app's agent guide; do not assume the
   schemas from a different build. `list_instances`, then select the intended
   Windows instance if necessary. `get_status` and `about` verify it.
2. Call `open_file` with the **Windows path** returned by `wslpath -w`, not
   `/home/...` or `/mnt/c/...`. In JSON, encode backslashes with a serializer.
   Use `ask_user: true` for the first import so the CSV time column is explicit;
   inspect actual loader settings before automating `config` values.
3. Use `list_topics`/`describe_topic` to discover real dataset/field paths, then
   `plot_tab` to create agent-owned raw plots. Do not invent series identifiers.
4. Add clearly labelled observation annotations using current tool schemas.
   Keep MuseBoard markers and any derived threshold markers distinct. Compare
   to saved algorithm candidates only when the report status is `complete` and
   its capture/source/marker hashes match; pending is not a zero-event result.
5. Save the private layout and focus the plots. Use `screenshot` for **synthetic
   data only** when its response would enter the AI context. Have the colleague
   verify real EEG plots locally; any real screenshots stay local and private.
   Do not call `read_series`, `evaluate`, screenshot or other tools in a way that
   returns personal signal values/images into prompts or logs. Report only
   configuration/count/hash checks without signal values.

If the Windows bridge cannot initialize from WSL, record the executable/version,
process boundary and failure without exposing discovery-file tokens. Keep manual
loading available. Do not open firewall ports or substitute the browser relay
without a separate reason. No MCP connection was exercised during this research.

## 7. Acceptance, evidence and rollback

Record software checks and Windows observations separately in a private receipt:

- Synthetic adapter tests and applicable Python lint/types pass. Run existing
  capture/analysis regressions if those modules change; preserve coverage gates.
- The colleague's selected capture ID and canonical hash match; marker snapshots
  match or an intervening edit is explicitly reported. No data source is replaced.
- Frame counts and per-channel values survive pivoting; staging hashes match;
  no gap is drawn as continuous data; a nonzero-origin marker aligns correctly.
- Windows GUI loads each intended channel, preserves raw values and reopens the
  layout with the selected clock. Optional MCP independently lists the intended
  Windows instance and opens a synthetic Windows-path file before private data.
- Canonical source hashes and marker revisions remain unchanged. Record tool,
  plugin and exporter versions and whether evidence is synthetic or recorded.

Keep units, physical timing, packet loss, electrode contact and activity
acceptance unknown until independently validated. PlotJuggler does not establish
the clinical meaning or cause of a spike.

Rollback: close only the experiment's PlotJuggler window, remove its local MCP
entry/wrapper and optional agent-plugin installation, and delete only identified
derived exports/layouts from both WSL and Windows staging. A portable application
can still leave per-user settings/extensions; inventory experiment-owned state
before removing it, preserving any pre-existing PlotJuggler configuration.
Preserve canonical
samples, SQLite, markers and algorithm reports. Disabling/removing the adapter
must leave MuseBoard capture, CSV export and stored-session analysis functional.

## Copyable task for the implementing AI

> Configure native Windows PlotJuggler for the colleague's existing MuseBoard
> blink-test capture using this guide. Run command-line work in WSL Bash. Inspect
> the current branch and preserve the colleague's detector work. Verify the exact
> capture ID and source hash; never substitute a newest capture. Implement only
> the isolated offline adapter and necessary synthetic tests, preserve both clocks,
> channel values, marker history and gaps, and keep exports private. Install/run
> the Windows tool on the target machine within the authorized setup scope.
> First prove manual CSV loading/layout reopening; add optional WSL-to-Windows
> stdio MCP access only when requested. Record actual Windows results and remaining
> checks. Do not change acquisition, implement the detector, commit or push.
