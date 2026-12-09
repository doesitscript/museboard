# PlotJuggler implementation research — Windows + WSL Bash

Researched: **2026-12-09**. Status: **research and AI handoff only**; no tool
installation, MCP configuration, exporter or PlotJuggler layout was implemented.

Target: **PlotJuggler 4 desktop on Windows x64**, with MuseBoard development,
data preparation and all command-line instructions in **WSL Bash**. This is not
a macOS installation guide or a proposal to move the GUI into WSLg.

Read in order:

1. [Context7 research and pinned sources](CONTEXT7-RESEARCH.md).
2. [AI implementation and configuration instructions](AI-IMPLEMENTATION-GUIDE.md),
   including Windows paths, the colleague's recording selection, data conversion,
   optional MCP access, acceptance checks and rollback.

Use PlotJuggler as an external offline companion to the existing stored-session
analysis scaffold. The first useful outcome is reopening the **same saved
blink-test capture** as the colleague, plotting each channel separately, and
locating saved observation times without altering acquisition or the detector.

The earlier multi-tool comparison is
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
