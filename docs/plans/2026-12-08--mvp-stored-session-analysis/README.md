# MVP Stored-Session Spike Analysis

Status: **approved scaffold in progress; the user will implement the spike
detector separately**.

The adjacent [teaching packet](../2026-12-08--mvp-stored-session-analysis_Teaching/README.md)
contains the signal_generator.py TDD walkthrough and links to its runnable starter tests.

The front page can identify a saved blink-test recording by the `single-blink`
and `triple-blink` marker labels, list registered algorithms, apply the
placeholder and reopen its saved pending report. The placeholder intentionally
performs no detection and cannot report "no spikes".

The reusable framework, revised selection behavior, API contract, dashboard
section and tests are described in [the implementation plan](PLAN.md). The
algorithm registry is designed to accept additional typed offline algorithms
without changing acquisition or capture storage. For a system overview comparing
this pending stored-session workflow with the implemented off-loop
`AF7`+`AF8` blink-sync detector (`sync_anchors.py`), see
[Blink Identification & Workflow Design](../../BLINK-IDENTIFICATION-DESIGN.md).

[PlotJuggler implementation research and handoff](tool_implementation/README.md)
provides a Windows companion-tool workflow for the same saved capture, including
Context7 sources, channel/clock conversion, Windows paths and optional AI control.
The isolated offline CSV/sidecar exporter is implemented at
`experiments/plotjuggler/`; Windows GUI loading, MCP and real-capture acceptance
remain pending. The official Windows x64 portable app is now SHA-256 verified
and extracted, and its CSV Loader previewed synthetic data. Full time-column
import/layout reopening remains pending; see the
[Windows setup handoff](tool_implementation/handoff_wsl.md).
