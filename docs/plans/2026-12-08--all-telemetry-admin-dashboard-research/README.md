# All-Telemetry Admin Dashboard Research (Python-Native & External Products)

Requested December 8, 2026. **Track 3 selected December 9, 2026; implementation
not started:** this packet
catalogs MuseBoard's existing dashboard and visualization research, defines the
target "display every collectible metric" admin-page workload from
[MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md),
evaluates the strongest **Python-native** dashboard frameworks and **external /
non-Python** telemetry products, and outlines the selected **NiceGUI + Lichtblick
hybrid**. Required design review and verification still apply. Delivery is tracked
in [DOE-88](https://linear.app/doesitscript/issue/DOE-88), with execution order
[DOE-89](https://linear.app/doesitscript/issue/DOE-89) (telemetry) →
[DOE-90](https://linear.app/doesitscript/issue/DOE-90) (shared hub) →
[DOE-91](https://linear.app/doesitscript/issue/DOE-91) (Track 3 integration).

> **Provenance note:** Context7 MCP was not attached to the active session and
> the local `ctx7` CLI wrapper reported an unconfigured API key (`CONTEXT7_API_KEY`).
> Rather than guessing or leaving claims unverified, all library and product
> findings were grounded using live web search against official upstream
> documentation alongside direct inspection of MuseBoard's existing documentation,
> `docs/TECH_STACK.md`, `docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`, and
> `docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md`.

## Packet Contents

- [PRAGMATIC-NEXT-STEP.md](PRAGMATIC-NEXT-STEP.md) — Concise summary of the
  selected next-step path (Track 3 Hybrid: `DOE-89` prerequisite telemetry →
  `DOE-90` shared `TelemetryAdminHub` → `DOE-91` opt-in `NiceGUI` +
  `Lichtblick` via `foxglove-websocket`, optional companions, and rollback
  guardrails).
- [APPENDIX.md](APPENDIX.md) — Grouped tabular reference of every evaluated
  Python-native framework, external telemetry/observability product, and
  architectural track, with dedicated **Pick Order & Reason** and **Potential
  Fit Inside MuseBoard** columns.
- [RESEARCH.md](RESEARCH.md) — Inventory of existing MuseBoard dashboard research,
  target telemetry workload profile, deep evaluation of Python-native frameworks
  (`NiceGUI`, `HoloViz Panel`, `Plotly Dash`, `Solara`, `Reflex`, `Shiny for
  Python`, `Marimo`, `Streamlit`, desktop `PyQtGraph`/`Dear PyGui`/`VisPy`, plus
  MuseBoard's existing React/WebGL stack) and external telemetry products
  (`Lichtblick`/`Foxglove`, `Grafana + QuestDB/TimescaleDB/Prometheus`, `NASA
  OpenMCT`, `Rerun`, `PlotJuggler 4`, plus cross-links to existing EEG workbench
  research), full telemetry-audit coverage matrix, and ranked recommendations.
- [PLAN.md](PLAN.md) — Recorded Track 3 decision, issue dependencies,
  architectural boundaries, and reversible implementation phases
  (`Apply / Verify / Undo`).

## Related Documents in MuseBoard

- Target telemetry specification:
  [MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md](../../MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md)
- Prerequisite acquisition & open-equivalents plan:
  [2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md](../2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md)
- Battery placement UX spike:
  [2026-12-08--headband-battery-indicator/PLAN.md](../2026-12-08--headband-battery-indicator/PLAN.md)
- Existing MuseBoard dashboard & visualization research folders:
  - [docs/dashboard/DESIGN-REVIEW.md](../../dashboard/DESIGN-REVIEW.md) &
    [SESSION-STATUS.md](../../dashboard/SESSION-STATUS.md)
  - [docs/visualize-discussion/research_comparison/README.md](../../visualize-discussion/research_comparison/README.md)
  - [docs/visualize-discussion/research_comparison/06-vispy-and-scientific-webgl.md](../../visualize-discussion/research_comparison/06-vispy-and-scientific-webgl.md)
  - [docs/visualize-discussion/research_comparison/07-eeg-exploration-workbenches.md](../../visualize-discussion/research_comparison/07-eeg-exploration-workbenches.md)
  - [docs/visualize-discussion/DEFERRED-EXPLORATION-PLAN.md](../../visualize-discussion/DEFERRED-EXPLORATION-PLAN.md)
  - [docs/visualize-discussion/IMPLEMENTATION-PLAN.md](../../visualize-discussion/IMPLEMENTATION-PLAN.md)
