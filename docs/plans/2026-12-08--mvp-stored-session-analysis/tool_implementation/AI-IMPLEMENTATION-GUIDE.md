# AI handoff: Windows PlotJuggler with WSL Bash

Implement this on the **colleague's Windows + WSL development machine**.
All command blocks below are Bash run inside WSL; the GUI and its MCP bridge are
Windows executables. Nothing in this handoff requires installing on the Mac.
Read [the research](CONTEXT7-RESEARCH.md) and the parent plan before starting.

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

## 3. Export the colleague's stopped recording privately

Use the configured capture root, which defaults to `recordings/`. The following
example assumes that default and a running loopback API inside this same WSL
environment. Set the capture ID from step 1. Do not print sample bodies into
agent messages, terminal logs or research documents.

```bash
export MUSEBOARD_CAPTURE_ID='REPLACE_WITH_VERIFIED_32_HEX_CAPTURE_ID'
export MUSEBOARD_API_BASE='http://127.0.0.1:8000'
[[ "$MUSEBOARD_CAPTURE_ID" =~ ^[0-9a-f]{32}$ ]] || exit 1
umask 077
pj_export_dir="$PWD/recordings/$MUSEBOARD_CAPTURE_ID/plotjuggler"
mkdir -p "$pj_export_dir"
git check-ignore "$pj_export_dir/samples.long.csv" || exit 1
curl --fail --silent --show-error \
  "$MUSEBOARD_API_BASE/api/captures/$MUSEBOARD_CAPTURE_ID" \
  --output "$pj_export_dir/capture.json"
curl --fail --silent --show-error \
  "$MUSEBOARD_API_BASE/api/captures/$MUSEBOARD_CAPTURE_ID/markers" \
  --output "$pj_export_dir/markers.json"
curl --fail --silent --show-error \
  "$MUSEBOARD_API_BASE/api/captures/$MUSEBOARD_CAPTURE_ID/samples.csv" \
  --output "$pj_export_dir/samples.long.csv"
curl --fail --silent --show-error \
  "$MUSEBOARD_API_BASE/api/captures/$MUSEBOARD_CAPTURE_ID/markers.csv" \
  --output "$pj_export_dir/markers.csv"
```

Validate status and capture identity from `capture.json` before using the files.
Require `stopped`, `failed` or `interrupted`; never stop an active capture to make
it eligible. Use `load_analysis_source` through the existing configured manager
when implementing the exporter: it checks file identity, count, channel bounds,
source hash, allowed partial tails and marker snapshot. An active capture's
sample export is already rejected by the existing API.

Full-capture CSV is the initial parity path: the algorithm scaffold analyzes the
whole capture. `GET /api/captures/{id}/ranges/{range_id}.csv` is an optional
completed-range export; do not silently crop the colleague's algorithm input.
Keep snapshots and a before/after canonical-source hash in the private output.

## 4. Implement the small offline adapter

**Proposed work, not an existing command:** add an isolated first-party
`experiments/plotjuggler/` exporter, documented in `experiments/README.md` and the
capability map when implemented. Keep it independent of acquisition and the
user-owned detector. Reuse capture validation; add no root runtime dependency
unless the implementation actually needs one. Use `uv run` for Python.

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

Write synthetic behavior tests before the adapter: four distinguishable channel
signals survive conversion; repeated timestamps do not collapse events; clock
reset/layout change/arrival gap splits segments; marker offsets do not shift;
partial-tail and source mutation behavior matches capture validation. Include
`TODO N18` on synthetic fixtures. No real EEG fixture enters Git.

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
