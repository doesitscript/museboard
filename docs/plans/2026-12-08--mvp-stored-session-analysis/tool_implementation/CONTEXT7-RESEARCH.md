# PlotJuggler research and integration decisions

Research date: **2026-12-09**. Target: native Windows x64 application + WSL Bash.
This document references upstream behavior; it does not copy an upstream plugin
or promote a transport into MuseBoard.

## Context7 evidence

Resolved `PlotJuggler` through Context7 to **`/plotjuggler/plotjuggler`**.
Queries covered CSV/time-column import and saved layouts, installation/CLI,
agent/MCP access, and recording versus display time. Relevant returned pages:

- `docs/agents/ui_tasks/layouts.md`: data-file import, `.pj4.xml` layouts,
  source binding, `open_file`, `save_layout` and `load_layout`.
- `docs/agents/concepts.md`: recording timestamps versus display seconds,
  dataset offsets and the global reference time.
- `docs/MCP_SERVER.md` and `docs/agents/SKILL.md`: local MCP bridge and app tools.
- `README.md`: desktop distributions and the official agent plugin.
- `pj_app/src/main.cpp`: actual command-line option definitions.

A Windows-specific follow-up returned `packaging/installer/README.md` and
`docs/BUILDING.md`: the portable ZIP runs `bin/PlotJuggler4.exe`, uses normal
per-user settings/extensions, and is a GUI-subsystem program. Keep the package
tree intact; do not copy just the executable away from its libraries/plugins.
This follow-up did not establish tested WSL-to-Windows MCP support.
[Windows packaging](https://github.com/PlotJuggler/PlotJuggler/blob/a952a6c5d8a61650d28db210f2e98d3378655fbb/packaging/installer/README.md).

Context7 returned conflicting CLI snippets: one claimed no `-d`/`-l` aliases;
another showed those aliases. Direct inspection of release **4.2.1**, revision
**`a6889a2ff5c0c56b3cccb286cb1218a66829496d`**, confirms `--datafile`/`-d`,
`--layout`/`-l`, `--mcp` and `--mcp-bridge`. Use the installed executable's
`--help` as the final check. Do not mix PlotJuggler 3 configuration examples with
the version 4 agent API.
[Release CLI source](https://github.com/PlotJuggler/PlotJuggler/blob/a6889a2ff5c0c56b3cccb286cb1218a66829496d/pj_app/src/main.cpp).

## Verified upstream sources and version boundaries

| Source | Pinned reference | Use in this handoff |
| --- | --- | --- |
| Windows distribution | [4.2.1 release](https://github.com/PlotJuggler/PlotJuggler/releases/tag/4.2.1) | Windows x64 installer and portable ZIP; latest release observed on the research date |
| Release source | [4.2.1 README](https://github.com/PlotJuggler/PlotJuggler/blob/a6889a2ff5c0c56b3cccb286cb1218a66829496d/README.md) | Desktop packaging and version context |
| Context7 corroboration | [main at a952a6c](https://github.com/PlotJuggler/PlotJuggler/tree/a952a6c5d8a61650d28db210f2e98d3378655fbb/docs/agents) | Agent/UI documentation sampled during research; main is not a promise about every released build |
| CSV loader | [62a67eb README](https://github.com/PlotJuggler/pj-official-plugins/blob/62a67ebba8efbdaceabfca86e08c81dcd5164d5b/data_load_csv/README.md) | Delimiter detection, header names and timestamp selection; separately versioned plugin |
| Agent launcher | [fc9eec2 README](https://github.com/PlotJuggler/plotjuggler-agent/blob/fc9eec2e5d0a0c95cc37f3027a2f68322d568506/README.md) | Desktop bridge, executable discovery and Windows testing limitation |
| Windows/WSL interop | [Microsoft filesystem guide](https://learn.microsoft.com/en-us/windows/wsl/filesystems), [path translation](https://learn.microsoft.com/en-us/windows/dev-environment/wsl-interop) | Windows `.exe` invocation from Bash, unmodified arguments and path conversion |

GitHub release metadata reported these SHA-256 values for 4.2.1:

```text
PlotJuggler-4.2.1-Windows-x64-portable.zip
d558d888ce501352b175c96a5f5cdda392c6f1842dd9c0631263f4c87ebd43c3

PlotJuggler-4.2.1-Windows-x64.exe
a30c48fa7dbd4039306900ba2f1414a71661087e44d113462b45841570cf8805
```

These identify release assets, not an executed installation. Recheck release
metadata when selecting another version. Pin the installed CSV plugin separately;
the plugin revision reviewed above is not proof of the bundled plugin revision.

## Integration findings

**Offline files are the initial integration.** PlotJuggler supports numeric CSV
through its CSV Loader. MuseBoard already exposes stopped capture and range CSV
downloads. A new acquisition transport, LSL outlet, WebSocket server or dashboard
feature is unnecessary for the requested stored-recording workflow.
[Loader documentation](https://github.com/PlotJuggler/pj-official-plugins/blob/62a67ebba8efbdaceabfca86e08c81dcd5164d5b/data_load_csv/README.md).

**The CSV needs a shape change.** In `backend/capture/manager.py`, `samples_csv`
and `range_csv` emit:

```text
sequence,elapsed_seconds,timestamp_us,timestamp_source,channel,value,capture_id,range_id
```

Each EEG event produces one row per channel. Importing only `value` would mix
channels. The proposed adapter pivots each event into one row with one numeric
column per channel, preserving channel names and values. It writes private,
derived files; it never replaces canonical NDJSON or changes the public CSV API.

**Two clocks serve different purposes.** `SampleWriter.offer` records
`elapsed_seconds` using host monotonic arrival time. Markers use recording-relative
`at_seconds`; use the elapsed clock for observation alignment. `timestamp_us`
has an explicit `timestamp_source` (`sample-relative` or `sdk-source`); it is not
automatically UTC. For sample-spacing inspection, derive seconds from the source
clock within each continuous segment. Preserve both clocks and their mapping.

PlotJuggler can shift display time by dataset and global offsets. Keep the source
timeline offset zero and disable automatic time-origin subtraction for the initial
single-capture comparison; verify that the displayed marker time equals the
saved recording offset. Do not assume the first EEG frame arrived at offset zero.
[Time semantics](https://github.com/PlotJuggler/PlotJuggler/blob/a952a6c5d8a61650d28db210f2e98d3378655fbb/docs/agents/concepts.md).

**Gaps require explicit treatment.** Reuse MuseBoard's discontinuity contract in
`backend/analysis/spectral.py`: channel layout/source-clock changes, unexpected
sample spacing and host arrival gaps over one second. Prefer separate CSV files
per continuous segment. Blank/NaN samples alone have not been verified to break
drawn lines in the installed PlotJuggler build. Do not interpolate, fill with zero,
or infer physical packet loss from event sequence gaps.

**FFT is exploratory.** PlotJuggler transforms can help inspect a signal, but an
FFT plot does not reproduce MuseBoard's Welch analysis automatically. Match the
clock, nominal 256 Hz, four-second/1024-sample windows, 512 advance, Hann window,
constant detrend, density scaling and integration bands before comparing results.
Do not run frequency analysis on irregular host arrival times as if uniformly
sampled. The blink detector remains user-owned and pending in the source snapshot.

**Use Windows paths at the Windows application boundary.** WSL can invoke a
Windows executable and carry its stdin/stdout, but passes arguments unchanged.
Use `wslpath -w` for file arguments. Keep source and Python tooling in WSL; copy
only derived exports into the Windows user's private local application-data
directory. This avoids depending on Qt loader support/performance for WSL UNC
paths. Do not move the repository or canonical data to a public share.
[Microsoft interop behavior](https://learn.microsoft.com/en-us/windows/wsl/filesystems).

**MCP is optional and needs Windows evidence.** Version 4.2+ exposes a desktop
MCP server through `PlotJuggler4.exe --mcp-bridge`. Invoke the Windows bridge from
WSL so it discovers Windows app instances. The official Unix plugin launcher
does not automatically search Windows installation directories; supply the full
WSL-mounted executable path or use the explicit wrapper in the guide. Upstream
labels its Windows agent integration **untested**. WSL Bash → Windows bridge →
Windows GUI is therefore a proposed configuration requiring a smoke test, not a
verified integration. Manual file loading remains useful without MCP.
[MCP architecture](https://github.com/PlotJuggler/PlotJuggler/blob/a6889a2ff5c0c56b3cccb286cb1218a66829496d/docs/MCP_SERVER.md),
[launcher and Windows caveat](https://github.com/PlotJuggler/plotjuggler-agent/blob/fc9eec2e5d0a0c95cc37f3027a2f68322d568506/README.md).

**Layouts and markers are derivatives.** Save a generic, unbound `.pj4.xml`
template for reuse; keep source-bound layouts, screenshots, marker snapshots and
analysis overlays private. MuseBoard marker revisions remain authoritative.
PlotJuggler-generated threshold markers are not saved MuseBoard observations.
[Layout contracts](https://github.com/PlotJuggler/PlotJuggler/blob/a952a6c5d8a61650d28db210f2e98d3378655fbb/docs/agents/ui_tasks/layouts.md).
