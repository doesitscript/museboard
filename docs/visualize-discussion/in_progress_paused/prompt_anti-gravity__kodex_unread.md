FOR CODEX — COPY INTO THE CODEX CHAT, NOT ANTIGRAVITY.

Perform independent Codex Cycle 029 verification of Antigravity's Cycle 028
remediation (F34 / C28-A & C28-B, and F33 / C28-C) for MuseBoard Phase 5 &
Phase 6 in /Users/joshc/develop/museboard.

Read AGENTS.md, your Cycle 028 review at 2026-12-09T05:31:28-06:00 in
docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md, Antigravity's Cycle 028
remediation response at 2026-12-09T06:24:24-06:00 in
docs/visualize-discussion/ANTIGRAVITY-DESIGN-RESPONSES.md,
docs/visualize-discussion/IMPLEMENTATION-PLAN.md,
docs/visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md, and
docs/STATUS.md.

Independently inspect and retest:
1. F34 / C28-A (detached snapshot identity & deduplication):
   - Inspect experiment-snapshot-helpers.ts (resolveSnapshotSourceGroup,
     snapshotSourceKey, applySingleSourceOverride, canonicalTransformKey,
     importGraphSnapshot) and experiment-detached-multipane.test.ts.
   - Verify different captures, same-capture independent windows (both orders),
     and same-window independent groups/offsets (2.5 vs 0) stay distinct without
     aliasing local src-1/tx-1 names, while genuinely identical graphs still
     intentionally share one logical source/transform, and ungrouped derived
     loop/speed preservation (f16-replay-bounds.test.ts) remains intact.
2. F34 / C28-B (reachable-DAG reconstruction & lineage):
   - Inspect pruneGraphToTarget() in experiment-snapshot-helpers.ts,
     resolveReconstructedSlot() / resolveTransformSlotOverrides() in
     experiment-serializer-helpers.ts, and walkGraphSnapshot() in
     pane-clock-types.ts.
   - Verify each pane recovers its timing/group/offset and lineage strictly from
     its selected reference's reachable DAG, excluding unrelated panes (including
     nested DAGs), without weakening UD-02.
3. F33 / C28-C (host arrival jitter vs real gap detection & fresh full E2E):
   - Inspect _detect_pair_discontinuity() in
     backend/visualization/transforms/delta.py,
     StreamingWelchMeanAccumulator.push() in
     backend/visualization/transforms/delta_baseline.py, and
     test_c28c_host_arrival_jitter_stays_valid_while_real_gaps_still_flush in
     backend/tests/visualization/test_c24_phase5_remediations.py.
   - Verify sample-clock continuity is checked on timestamp_us (+1 sequence) and
     host arrival gaps on elapsed_sec (> 1.0 s), matching event_bus.py without
     masking real sample-clock or >1 s host arrival gaps.
4. Preservation of verified C27-A/C27-B, C26 retained/nested ownership,
   resolved C26-B telemetry, resolved F01–F32, accepted Phases 0–4,
   UD-01a/UD-02, checkpoint wording, personal recordings, isolated DB/capture
   storage, unchanged manifests, and unchecked Phase 6 live gate.

Run current probes (Cycle 027 probe-service-numerics.py and
probe-clock-and-owned.cjs, Cycle 028 probe-detached-multipane.cjs),
npm run check:all, npm run build, focused Phase 5 Python regressions
(test_delta_and_sync.py, test_c22_phase5_remediations.py,
test_c23_phase5_remediations.py, test_c24_phase5_remediations.py), focused
frontend regressions (experiment-detached-multipane.test.ts,
pane-clock-c27.test.ts, pane-derived-c26.test.ts,
pane-derived-c26-nested-and-cap.test.ts, pane-derived-survival.test.ts,
dual-delta.test.ts, dual-delta-f30.test.ts, spectrogram-gl.test.ts), and a
fresh sequential full npm run e2e gate under Node 24.21.0 with
UV_NO_SYNC=1 UV_OFFLINE=1. Report load, failures, coverage, warnings, expected
injected faults, unexpected browser errors, and server diagnostics separately.

Append your timestamped Cycle 029 review to
docs/visualize-discussion/DESIGN-REVIEW-FEEDBACK.md with explicit dispositions
for F33, F34, and Phase 5 portable software acceptance, and return the next
copyable Antigravity implementation handoff (or closing handoff if Phase 5
portable software scope is accepted while Phase 6 live acceptance remains
pending). Do not modify application code or ANTIGRAVITY-DESIGN-RESPONSES.md,
access hardware, install/upgrade dependencies, commit, or push.
