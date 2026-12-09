# PlotJuggler implementation research — Windows + PowerShell/WSL Bash

Researched: **2026-12-09**. Status: **offline adapter implemented; the official
Windows x64 portable app is SHA-256 verified and extracted, and a synthetic CSV
was previewed in the GUI loader. Time-column import/layout, MCP configuration,
and real-capture acceptance remain pending.**

Target: **PlotJuggler 4 desktop on Windows x64**, with MuseBoard source/data in
the existing WSL checkout and native Windows command-line or WSL Bash options.
This is not a macOS installation guide or a proposal to move the GUI into WSLg.

Read in order:

1. [Context7 research and pinned sources](CONTEXT7-RESEARCH.md).
2. [AI implementation and configuration instructions](AI-IMPLEMENTATION-GUIDE.md),
   including Windows paths, the colleague's recording selection, data conversion,
   optional MCP access, acceptance checks and rollback.

Use PlotJuggler as an external offline companion to the existing stored-session
analysis scaffold. The first useful outcome is reopening the **same saved
blink-test capture** as the colleague, plotting each channel separately, and
locating saved observation times without altering acquisition or the detector.

The offline adapter is `experiments/plotjuggler/export.py`; it fetches only
capture/marker metadata from the loopback API, validates canonical samples,
creates separate clock-aware CSV segments, and saves marker/source provenance
sidecars. This avoids opening SQLite on the Windows/WSL UNC boundary. It has
focused synthetic tests. It does not read or select private recordings
automatically, install PlotJuggler, configure MCP, or claim that a real capture
was loaded. See [the WSL handoff](handoff_wsl.md) for Windows results and the
remaining regression/data-dependent checks. The earlier multi-tool comparison is
[07 — EEG & Signal Exploration Workbenches](../../../visualize-discussion/research_comparison/07-eeg-exploration-workbenches.md).
Its broad CSV/JSON/streaming claims need the version and loader qualifications
in this folder. In particular, MuseBoard's existing CSV is in long format and
needs a channel-column adapter for this workflow.

## Branch and source snapshot

The working checkout was detached when this task began. It is now on local
branch `DOE-83Spike_Implement_1st_Algorithm`, tracking
`origin/DOE-83Spike_Implement_1st_Algorithm`. Source inspected for this handoff:
`8ce378e574ab52881ba9df3f72be4df13c6e8381` (`WIP algorithm share`). The pre-existing
edit to `docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md` was preserved.
No commit or push was performed by this task.

This snapshot supersedes the earlier relative-alpha-only draft: the current
scaffold selects a blink-test recording and registers `blink_spike_candidates`
version `1.0.0` with status `implementation_pending`. The colleague owns the
detector implementation. Reinspect these contracts when their branch advances.

Recordings and SQLite state are ignored local files: **checking out the branch
does not transfer the colleague's dataset**. The implementing AI must identify
the same capture and verify its source hash; it must report missing private data
instead of silently choosing a different recording or generating replacement data.

## Verification of this handoff

Repository source/contracts, upstream release/source documentation and Microsoft
WSL documentation were inspected. Markdown links, Bash block syntax and Git
whitespace are checked locally. Windows installation, WSL interop, GUI CSV loading,
MCP connectivity, gaps and layout reopening still need target-machine evidence.
Synthetic acceptance checks described here do not certify hardware timing,
channel units, contact quality or a user's named activity.
