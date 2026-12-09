# MVP Stored-Session Spike Analysis

Status: **approved scaffold in progress; the user will implement the spike
detector separately**.

The front page can identify a saved blink-test recording by the `single-blink`
and `triple-blink` marker labels, list registered algorithms, apply the
placeholder and reopen its saved pending report. The placeholder intentionally
performs no detection and cannot report "no spikes".

The reusable framework, revised selection behavior, API contract, dashboard
section and tests are described in [the implementation plan](PLAN.md). The
algorithm registry is designed to accept additional typed offline algorithms
without changing acquisition or capture storage.

[PlotJuggler implementation research for Windows + WSL Bash](tool_implementation/README.md)
provides an offline companion-tool handoff for the same saved capture, including
Context7 sources, channel/clock conversion, Windows paths and optional AI control.
This handoff is documentation; the tool integration has not been implemented.
