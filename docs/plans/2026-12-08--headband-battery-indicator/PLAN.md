# Headband battery indicator — research spike and UX plan

Status: **draft / planning only (not yet approved for implementation)**.

## Origin and references

Tracked in [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L31-L36) under
*Proposed features and UX spikes*:

> Headband battery indicator: run a research spike (including AI-assisted UX
> research) to evaluate the best way to surface battery status—such as on the
> initial page, an admin/status view, a persistent cross-page status bar, or
> another layout pattern—and implement the chosen design once reviewed.

## Goal

1. Verify what headband battery telemetry is actually available from the
   configured acquisition transport(s) without degrading EEG streaming.
2. Run a UX research spike (including AI-assisted UX research) to compare
   placement patterns—initial/dashboard page, admin/status view, persistent
   cross-page status bar, or a hybrid—and recommend a design for review.
3. Implement the chosen design only after the spike results and design are
   reviewed.

## Research entry — transport telemetry verification (required before UI design)

Verify what telemetry the transport actually provides before locking in UI
contracts or visual states:

- **Default `OpenMuse/Bleak` path (MS-03 / Athena):** Check whether battery
  level is exposed passively in the active stream, only during connect/control
  queries, or via a standard BLE Battery Service (`0x180F`)—and verify whether
  reading or polling battery affects EEG streaming stability.
- **Transport parity and honest fallback:** Other transports (`libmuse`,
  synthetic/replay mode, and the planned Linux acquisition adapter) may report
  battery differently or not at all. Define an explicit **Unknown / Unavailable**
  state from the start rather than assuming a live percentage is always present
  or falling back to misleading defaults (e.g., `0%`).

## Case-by-case considerations (bring up during the spike if needed)

The items below are captured as design considerations to evaluate as needed
once telemetry capabilities are known:

1. **Freshness and disconnect honesty**
   - A battery reading is only as good as when it was last heard. If the
     headband disconnects or stops reporting battery, showing a frozen
     percentage looks live when it is not.
   - Prefer showing the last-known level with a clear stale/disconnected state
     (or dimming/clearing it) rather than conflating stale input with actual
     device power state.

2. **Offline / replay noise and hybrid placement option**
   - A persistent status bar is useful during active sessions, but its main
     downside is visual noise when doing offline review with no headband
     connected.
   - **Hybrid option to evaluate in the spike:** a compact, low-noise hardware
     status strip or pill in the shared header (prominent when connected or low
     battery, collapsed or hidden during offline review), paired with richer
     details (last-updated timestamp, firmware, raw telemetry/charging state if
     available) on the dashboard/admin view.

3. **Thresholds without interrupting capture**
   - Evaluate low-battery thresholds that inform without disrupting active
     work: e.g., a pre-flight heads-up before starting a long recording if
     battery is low, and a non-blocking warning during an active recording—never
     a modal dialog that steals focus while dropping bookmarks.
   - Pair color with icon and text (percentage plus explicit state label) so
     status does not rely on color alone.

4. **Session metadata provenance (low priority / optional)**
   - Not high priority, but worth considering later: recording start/end (or
     periodic) battery levels in session metadata when available could help
     diagnose unexpected mid-session BLE dropouts by separating a dying battery
     from a Bluetooth stack drop.

## Next steps

- [ ] Complete the transport telemetry research entry above and record actual
      findings (distinguishing verified MS-03/OpenMuse behavior from unverified
      assumptions).
- [ ] Run the UX placement spike (including AI-assisted UX research) comparing
      initial page, admin/status view, persistent status bar, and hybrid
      layouts.
- [ ] Review and approve the recommended design before starting implementation.
