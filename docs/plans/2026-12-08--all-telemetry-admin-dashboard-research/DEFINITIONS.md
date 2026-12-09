# Definitions & Visual Guide: All-Telemetry Admin Dashboard Options

This companion guide explains the terminology, UI components, and tradeoffs referenced in [PLAN.md](PLAN.md) and [RESEARCH.md](RESEARCH.md) in plain English, with concrete Muse S Athena (`MS-03`) examples and links to live visual demos.

---

## 1. Visual Examples & Live Galleries (What These Tools Look Like)

Because NiceGUI, ECharts, Marimo, and Lichtblick are interactive web/desktop tools, the fastest way to picture them is to glance at their official galleries and live component docs:

| Tool / Component | Where to See It | What to Look For |
| :--- | :--- | :--- |
| **NiceGUI (Track 1 — overall look & feel)** | [nicegui.io](https://nicegui.io/) | Modern Material/Quasar dark-or-light web UI with cards, switches, badges, and live controls—all written in Python. |
| **NiceGUI Charts (`ui.echart`)** | [nicegui.io/documentation/echart](https://nicegui.io/documentation/echart) | Interactive Apache ECharts widgets embedded inside a Python page. |
| **Apache ECharts Waveforms** | [echarts.apache.org/examples/en/index.html](https://echarts.apache.org/examples/en/index.html) | Under **Line**, look for **"Dynamic Data + Time Axis"** to see what a live scrolling line/waveform chart looks like. |
| **NiceGUI JSON Tree (`ui.json_editor`)** | [nicegui.io/documentation/json_editor](https://nicegui.io/documentation/json_editor) | Collapsible, searchable tree view of structured JSON payloads. |
| **NiceGUI Data Tables (`ui.aggrid`)** | [nicegui.io/documentation/aggrid](https://nicegui.io/documentation/aggrid) | Sortable, filterable, spreadsheet-like status tables (great for per-channel health or packet-drop rows). |
| **Marimo (Offline RE notebooks)** | [marimo.io/gallery](https://marimo.io/gallery) & [docs.marimo.io/examples](https://docs.marimo.io/examples) | Clean reactive Python notebooks that double as interactive data-inspection apps (sliders, tables, plots). |
| **Lichtblick (Track 2 — external cockpit)** | [github.com/lichtblick-suite/lichtblick](https://github.com/lichtblick-suite/lichtblick) | Multi-pane dark robotics/sensor telemetry studio with synced plots, 3D pose view, raw message trees, and timelines. |
| **State Transitions Panel (Lichtblick / Foxglove)** | [docs.foxglove.dev/docs/visualization/panels/state-transitions](https://docs.foxglove.dev/docs/visualization/panels/state-transitions) | Horizontal color-coded timeline bars showing discrete state changes over time, synced with waveform plots. |

---

## 2. Track 1 (NiceGUI) Controls & Widgets Explained

### What does "Bi-Directional Admin Controls" mean?
- **Read-only (one-way):** The backend pushes numbers/charts to your screen, and you can only *look* at them (this is mostly how **Track 2 / Lichtblick** works out of the box).
- **Bi-directional (two-way):** Your screen doesn't just display live telemetry—it also has buttons, switches, and inputs that **send commands back** into MuseBoard's running FastAPI backend in real time.

**Concrete examples of when bi-directional controls help:**
- **Debug Raw BLE Capture Toggle (`ui.switch`):** Normally you keep raw Bluetooth byte logging **off** so recordings stay small. If you notice weird battery readings or want to inspect unknown bytes, you flip one switch on the admin page to start logging `debug_raw_ble.ndjson` mid-session, then flip it back off 30 seconds later—without restarting the app or editing config files.
- **Query Headband Status (`v6` / `s` button):** Click a button to ask the Muse headband to re-send its firmware/status JSON on demand.
- **Reset Drop/Error Counters:** After adjusting the headband on your head, click "Reset Counters" to see if packet drops have stopped from *this moment forward*.

---

### Throttled ECharts Waveforms
- **What it looks like:** A scrolling oscilloscope or ECG-style line graph (time moving left-to-right on the X-axis, signal amplitude on the Y-axis). You can stack multiple lines—for example, 4 primary EEG channels (`TP9`, `AF7`, `AF8`, `TP10`), 4 Aux EEG channels, 16 Optics/PPG lines, or 6 IMU accelerometer/gyroscope lines.
- **What "throttled 10–20 FPS" means:** The Muse headband sends EEG at **256 samples per second**. Trying to redraw a browser DOM chart 256 times every second would bog down the browser. Instead, Python collects all 256 samples/sec safely in memory (zero data loss) and only refreshes the visual chart on your screen **10 to 20 times per second** (every 50–100 ms).
  - That looks smooth enough for an **admin sanity check** ("Is Optics alive? Did IMU spike when I nodded? Is `AF7` flatlining?").
  - Meanwhile, MuseBoard's main **Visualization Workspace** keeps using **60 FPS WebGL (`webgl-plot`)** for silky-smooth primary EEG viewing.
- **When it helps:** Immediately verifying that every single sensor stream (`EEG`, `AUX`, `OPTICS`, `IMU`, `DRL/REF`) is actually arriving, moving, and not stuck at zero or railing to max amplitude.

---

### JSON Tree (`ui.json_editor`)
- **What it looks like:** An expandable/collapsible nested outline (like Finder folders or browser DevTools JSON view) showing key-value pairs with syntax highlighting and search.
- **What goes inside it:** The Muse headband's **`CONTROL` GATT JSON** messages—things like firmware version (`fw: "3.1.29"`), active preset (`p1041`), battery percentage (`bp`), hardware status (`s`), and handshake replies (`v6`).
- **When it helps:** Instead of digging through terminal logs to find a single line of squashed JSON, you glance at a clean tree to verify: *"Did the headband actually accept preset `p1041`? What exact firmware string did it report? Did any new undocumented key show up in the status reply?"*

---

### Hex Viewer
- **What it looks like:** A fixed-width (monospace) table or scrolling box showing raw bytes in hexadecimal pairs (e.g., `88 00 5A 1F 04 00 ...`) alongside timestamps and BLE characteristic UUIDs.
- **What goes inside it:** Opt-in raw Bluetooth packets—especially the **unparsed or partially understood bytes** on `MS-03` firmware `3.1.29`, such as:
  - the **~186–228 trailing bytes** after the battery percentage in packet `0x88` (where battery voltage or thermistor `TEMPERATURE` might be hiding),
  - the **3 unknown header bytes** (`subpkt_unknown`), and
  - raw `0x53` DRL/REF frames before/while validating our decoder.
- **When it helps:** You will rarely look at this during normal meditation/EEG sessions. It comes into play when you are **investigating hardware mysteries** (like *"Does `MS-03` actually send temperature inside `0x88`?"* or *"Why did the decoder reject this packet?"*).

---

### Gate Badges
- **What they look like:** Small color-coded pill labels (with clear text—not color alone) next to metrics or in a dedicated status matrix, such as:
  - `LIVE & VERIFIED` (green)
  - `UNVERIFIED — GATED (N14)` (amber)
  - `SYNTHETIC FIXTURE (N18)` (blue)
  - `LIBMUSE-ONLY (OPEN EQUIVALENT)` (gray/purple)
  - `UNAVAILABLE ON MS-03` (muted/crossed)
- **When they help:** MuseBoard has strict honesty rules (validation gates `N13`, `N14`, `N17`, `N18` in `VALIDATION-TODO.md`). For example, we can compute a math formula for "electrode contact quality" today, but until you run the physical `N14` lift-and-restore test on your real headband, it's **not** proven to be accurate. Gate badges make sure you—or your future self two months from now—never mistake an uncalibrated formula or synthetic test number for verified hardware truth, and never waste time wondering why `PRESSURE` or the consumer app's "Calmness/Bird" score is blank.

---

## 3. What Is "Optional Marimo for Offline RE"?

- **What "RE" means:** **Reverse-Engineering** (analyzing saved raw data after a session to figure out what unknown bytes mean or to tune math algorithms).
- **What Marimo is:** A modern, open-source **reactive Python notebook** (similar to Jupyter, except stored as clean `.py` files with no hidden out-of-order cell bugs—when you drag a slider or edit a formula, every dependent table and plot updates automatically).
- **When you'd use it (offline, not live):**
  1. You run a 2-minute live `MS-03` recording with raw BLE debug capture turned on, saving `recordings/<id>/debug_raw_ble.ndjson` and `drl_ref.ndjson`.
  2. Later, with the headband turned off, you open a Marimo notebook pointing at that saved folder.
  3. You slice the trailing bytes of `0x88` as 16-bit integers/floats to see if one of them tracks battery voltage or temperature, test your `0x53` DRL/REF decoder against real hex frames, or verify your `N13` packet-drop and `N14` contact-quality math against recorded `fit → lift → restore` timestamps.
- **Why it's "optional":** You don't need Marimo to run MuseBoard's live admin dashboard; it's just a great dev-only companion for inspecting saved files.

---

## 4. What Are "State Transitions"? (And Are They in Track 1?)

### What a State Transitions panel looks like
Instead of a jagged wavy line (like EEG voltage), a **State Transitions** panel is a **horizontal timeline of colored blocks** showing discrete states or events over time—for example:

```text
Artifacts:  [   NORMAL   ][ BLINK ][     NORMAL     ][ JAW_CLENCH ][   NORMAL   ]
Motion:     [   STILL                  ][ HEAD_MOTION ][          STILL         ]
BLE Link:   [   STREAMING                              ][ GAP ][   STREAMING    ]
```

### How it helps you
When you align that horizontal bar **directly above or below your EEG/Optics waveforms** on the same time axis, you can instantly see *cause and effect*:
- *"Oh, that huge spike on `AF7`/`AF8` at `02:14` lines up right under a `BLINK` block—it's an eye blink, not a brainwave surge."*
- *"That flatline at `05:30` lines up with a `BLE GAP` block—the Bluetooth link dropped packets there."*
- *"That noisy burst across all 4 channels lines up with `JAW_CLENCH` and `HEAD_MOTION`."*

### Is it part of Track 1 (NiceGUI)?
- **Not automatically out of the box.** The **State Transitions panel** is a **native, built-in feature of Track 2 (Lichtblick)** (inherited from Foxglove), where it automatically syncs zoom/pan with all your waveform plots.
- In **Track 1 (NiceGUI)**, you don't get that prebuilt synced robotics timeline for free—by default you get **live status badges** (e.g., a pill that lights up `BLINK` or `HEAD_MOTION` right now) plus a **timestamped event log table**. You *could* build a custom horizontal state-timeline chart in ECharts inside NiceGUI, but that is extra custom chart code we'd have to write ourselves.

---

## 5. Clarifying Track 4 (First-Party React + TypeScript Consolidation)

> *Question: Is Track 4 saying, "If you want, we can do this right and invest significant effort into a powerful TypeScript/React implementation"?*

**Mostly yes—with one important nuance about *when* to make that investment:**

- **What Track 4 gives you:** Everything lives natively inside MuseBoard's existing **React 19 + TypeScript + `webgl-plot` + `dockview-react`** app at a route like `/admin/telemetry`. That means:
  - **Zero extra UI frameworks or external apps** (no `nicegui` dependency, no separate Lichtblick window).
  - **Native 60 FPS GPU waveforms** across all streams using the exact `webgl-plot` engine already proven on your Intel Mac.
  - **One unified toolchain:** shared TypeScript types, one UI design language, and one Vitest/Playwright/lint suite.
- **Why it isn't automatically the #1 first step (the nuance):**
  - Track 1 (NiceGUI) and Track 2 (Lichtblick) aren't "hacky" or "wrong"—they are **low-cost exploration and debugging tools** while the new telemetry streams (`AUX`, `OPTICS`, `IMU`, `0x53`, `0x88` trailing bytes, derived bands/artifacts) are still being decoded and validated.
  - Building a dense, 30+ channel all-telemetry admin page in strict TypeScript/React **up front** takes noticeably more coding and test maintenance—and if a schema or debug view changes three times while you're still reverse-engineering `0x88` or tuning `N14`, you end up refactoring React components, types, and Playwright tests repeatedly.
- **The pragmatic way to think about all 4 tracks:**
  - **Track 2 (Lichtblick):** Lowest effort (~100–150 LOC bridge), maximum built-in signal-debugging features (3D IMU, synced State Transitions, `.mcap` replay), read-only external app.
  - **Track 1 (NiceGUI):** Low–medium effort (100% Python), lives inside MuseBoard with bi-directional admin controls (debug toggle, JSON tree, hex viewer, gate badges), throttled 10–20 FPS charts.
  - **Track 3 (Hybrid):** Use **Track 2** for deep multi-rate waveforms/3D IMU/State Transitions + a lightweight **Track 1** page for live controls and gate matrices.
  - **Track 4 (React/TS):** Highest upfront effort, cleanest long-term single-app experience—best either if you already know you want everything under one React roof from day one, **or** as a later consolidation step once the telemetry contracts settle down.
