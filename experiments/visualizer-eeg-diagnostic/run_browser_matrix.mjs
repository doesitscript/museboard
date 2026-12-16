#!/usr/bin/env node
/**
 * Non-personal browser diagnostic matrix runner for DOE-96 (F08 repaired).
 * - Resolves pane-specific leases/transforms/topics via /api/_diag/status (never global topics[0]).
 * - Records supported per-plugin/source cases, including missing C6 loss and F05-F07.
 * - Asserts delivery prerequisites, cutoff counts, UI state/pixels, and unexpected errors; exits nonzero on failure.
 */

import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import {
  apiJson,
  check,
  computePixelDiffPct,
  evaluateChecks,
  measureStageWindow,
  readPaneUiState,
  receiptReplacer,
  resolvePaneGraph,
  stopAllSessions,
  waitForPaneDelivery,
  waitMs,
} from "./matrix_helpers.mjs";

const ALL_PLUGINS = [
  "raw-stream",
  "butterchurn",
  "scientific-waveform",
  "scientific-spectrogram",
  "scientific-psd-bands",
  "scientific-dual-delta",
];

function parseArgs(argv) {
  const opts = {
    uiUrl: "http://127.0.0.1:5175",
    apiUrl: "http://127.0.0.1:8002",
    out: ".artifacts/doe-96-diag/post_fix_matrix_v2.json",
    quick: false,
    phases: null,
    plugins: null,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--ui-url" && argv[i + 1]) opts.uiUrl = argv[++i];
    else if (arg === "--api-url" && argv[i + 1]) opts.apiUrl = argv[++i];
    else if (arg === "--out" && argv[i + 1]) opts.out = argv[++i];
    else if (arg === "--plugins" && argv[i + 1])
      opts.plugins = argv[++i].split(",");
    else if (arg === "--quick") opts.quick = true;
    else if (arg === "--phases" && argv[i + 1])
      opts.phases = argv[++i].split(",");
  }
  return opts;
}

async function openWorkspaceFresh(page, uiUrl) {
  await page.goto(uiUrl, { waitUntil: "domcontentloaded" });
  const vizTab = page.getByTestId("tab-visualization");
  await vizTab.waitFor({ state: "visible", timeout: 10000 });
  await vizTab.click();
  await page
    .getByTestId("visualization-workspace")
    .waitFor({ state: "visible" });
}

async function addSinglePane(page, pluginId) {
  for (let i = 0; i < 12; i += 1) {
    const closeBtns = page.locator("[data-testid^='pane-close-btn-']");
    if ((await closeBtns.count()) === 0) break;
    await closeBtns.first().click();
    await waitMs(120);
  }
  await page.getByTestId("add-pane-select").selectOption(pluginId);
  await page.getByTestId("add-pane-btn").click();
  const pane = page.locator("[data-testid^='viz-pane-']:visible").first();
  await pane.waitFor({ state: "visible", timeout: 8000 });
  const testId = await pane.getAttribute("data-testid");
  const paneId = testId.replace("viz-pane-", "");
  return { pane, paneId };
}

function requiredSlotKeysForPlugin(pluginId) {
  if (pluginId === "scientific-dual-delta")
    return ["slot:traceA", "slot:traceB", "tx:dual_delta"];
  if (pluginId === "butterchurn") return ["slot:left", "slot:right"];
  if (
    pluginId === "scientific-spectrogram" ||
    pluginId === "scientific-psd-bands"
  ) {
    return ["slot:spectrum"];
  }
  return ["slot:primary"];
}

function defaultUpstreamTopics(graph) {
  return [...new Set(graph.upstreamKeys)];
}

async function restartDualReplays(apiUrl, paneId) {
  const graph = await waitForPaneDelivery(apiUrl, paneId, [
    "slot:traceA",
    "slot:traceB",
  ]);
  for (const key of graph.upstreamKeys.filter((key) =>
    key.startsWith("replay:"),
  )) {
    await apiJson(
      apiUrl,
      `/api/visualization/replay/${encodeURIComponent(key.slice(7))}`,
      "PATCH",
      { action: "restart" },
    );
  }
}

async function bindCapturePlugin(
  page,
  pane,
  paneId,
  pluginId,
  capA,
  capB,
  endSec = "3.0",
  apiUrl,
) {
  await pane.getByTestId(`pane-source-${paneId}`).selectOption(capA);
  await waitMs(500);
  await pane.getByTestId(`pane-end-${paneId}`).fill(endSec);
  await waitMs(500);
  if (pluginId === "scientific-dual-delta") {
    await pane
      .getByTestId(`pane-slot-source-${paneId}-slotB`)
      .selectOption(capB);
    await pane.getByTestId(`pane-slot-end-${paneId}-slotB`).fill(endSec);
    await waitMs(500);
    await pane.getByTestId(`pane-channel-${paneId}`).selectOption("AF7");
    await pane
      .getByTestId(`pane-slot-channel-${paneId}-slotB`)
      .selectOption("AF8");
    await restartDualReplays(apiUrl, paneId);
  } else if (pluginId === "butterchurn") {
    await pane
      .getByTestId(`pane-slot-source-${paneId}-right`)
      .selectOption(capB);
    await pane.getByTestId(`pane-slot-end-${paneId}-right`).fill(endSec);
  }
}

async function runC1AndC2(page, opts, results) {
  for (const pluginId of ALL_PLUGINS) {
    await stopAllSessions(opts.apiUrl, page);
    const { pane, paneId } = await addSinglePane(page, pluginId);
    await pane.getByTestId(`pane-source-${paneId}`).selectOption("live");
    if (pluginId === "scientific-dual-delta") {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-slotB`)
        .selectOption("live");
    } else if (pluginId === "butterchurn") {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-right`)
        .selectOption("live");
    }
    await waitMs(450);
    const m = await measureStageWindow(pane, paneId, 1000);
    const graph = await resolvePaneGraph(opts.apiUrl, paneId);
    const totalFwd = graph.topics.reduce((acc, t) => acc + t.forwarded, 0);
    const checks = [
      check(
        "header_unbound",
        m.afterUi.headerState === "unbound",
        `got ${m.afterUi.headerState}`,
      ),
      check(
        "inactive_banner",
        Boolean(m.afterUi.inactiveBanner),
        "missing banner",
      ),
      check(
        "inactive_stage_class",
        m.afterUi.hasInactiveStageClass,
        "missing class",
      ),
      check("zero_motion", m.pixelDiffPct === 0, `diff=${m.pixelDiffPct}%`),
      check("zero_forwarded", totalFwd === 0, `forwarded=${totalFwd}`),
      ...(pluginId === "butterchurn"
        ? [
            check(
              "below_note",
              Boolean(m.afterUi.belowNote?.includes("no EEG")),
              String(m.afterUi.belowNote),
            ),
          ]
        : []),
    ];
    results.push({
      plugin_id: pluginId,
      delivery_mode: "unbound",
      case_id: "C1",
      selected_source: "unbound",
      pixel_diff_pct_1s: m.pixelDiffPct,
      dom_changed_1s: m.domChanged,
      ui: m.afterUi,
      graph_topics: graph.topics,
      evaluation: evaluateChecks(checks),
    });
  }

  for (const pluginId of ["butterchurn", "raw-stream"]) {
    await stopAllSessions(opts.apiUrl, page);
    await apiJson(opts.apiUrl, "/api/_diag/live/configure", "POST", {
      capture_alias: "cap_A",
      start_held: true,
      speed: 1.0,
      loop: true,
    });
    await apiJson(opts.apiUrl, "/api/sessions", "POST", {
      device_id: "diag-recorded-ms03",
    });
    await waitMs(350);
    await page.getByTestId("refresh-sources-btn").click();
    await waitMs(200);
    const { pane, paneId } = await addSinglePane(page, pluginId);
    await pane.getByTestId(`pane-source-${paneId}`).selectOption("live");
    if (pluginId === "butterchurn") {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-right`)
        .selectOption("live");
    }
    await waitMs(450);
    const m = await measureStageWindow(pane, paneId, 1000);
    const graph = await resolvePaneGraph(opts.apiUrl, paneId);
    const adapterSamples = graph.live_adapter?.samples_emitted ?? -1;
    const checks = [
      check(
        "zero_adapter_samples",
        adapterSamples === 0,
        `samples=${adapterSamples}`,
      ),
      check(
        "header_waiting",
        m.afterUi.headerState === "waiting (no EEG)",
        `got ${m.afterUi.headerState}`,
      ),
      check(
        "inactive_banner",
        Boolean(m.afterUi.inactiveBanner),
        "missing banner",
      ),
      check("inactive_stage", m.afterUi.hasInactiveStageClass, "missing class"),
      check("zero_motion", m.pixelDiffPct === 0, `diff=${m.pixelDiffPct}%`),
      ...(pluginId === "butterchurn"
        ? [
            check(
              "below_note",
              Boolean(m.afterUi.belowNote?.includes("no EEG")),
              String(m.afterUi.belowNote),
            ),
          ]
        : []),
    ];
    results.push({
      plugin_id: pluginId,
      delivery_mode: "live_substitute",
      case_id: "C2",
      selected_source: "live_sub:cap_A(start_held)",
      pixel_diff_pct_1s: m.pixelDiffPct,
      dom_changed_1s: m.domChanged,
      ui: m.afterUi,
      graph_topics: graph.topics,
      evaluation: evaluateChecks(checks),
    });
  }
}

async function runReplayMatrix(page, opts, capA, capB, results) {
  let butterchurnPresets = [];
  for (const pluginId of ALL_PLUGINS.filter(
    (id) => !opts.plugins || opts.plugins.includes(id),
  )) {
    await stopAllSessions(opts.apiUrl, page);
    const { pane, paneId } = await addSinglePane(page, pluginId);
    await bindCapturePlugin(
      page,
      pane,
      paneId,
      pluginId,
      capA,
      capB,
      "3.0",
      opts.apiUrl,
    );
    if (pluginId === "butterchurn") {
      const optsList = await pane
        .locator("[data-testid='butterchurn-preset-select'] option")
        .allTextContents()
        .catch(() => []);
      butterchurnPresets = optsList.slice(0, 2);
    }
    await pane.getByTestId(`pane-speed-${paneId}`).selectOption("2");
    const preGraph = await waitForPaneDelivery(
      apiUrlOr(opts),
      paneId,
      requiredSlotKeysForPlugin(pluginId),
    );
    await waitMs(2200);
    const activeSample = await measureStageWindow(pane, paneId, 1000);

    if (pluginId === "scientific-dual-delta") {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-slotB`)
        .selectOption(capA);
      await pane.getByTestId(`pane-slot-end-${paneId}-slotB`).fill("3.0");
    } else {
      await pane.getByTestId(`pane-source-${paneId}`).selectOption(capB);
      await pane.getByTestId(`pane-end-${paneId}`).fill("3.0");
    }
    if (pluginId === "scientific-dual-delta")
      await restartDualReplays(opts.apiUrl, paneId);
    await waitMs(2200);
    const contrastShot = await pane
      .locator(".viz-pane-stage")
      .screenshot({ animations: "allow" });
    const contrastDiffPct = computePixelDiffPct(
      activeSample.shot2,
      contrastShot,
    );
    const contrastUi = await readPaneUiState(pane, paneId);
    const contrastGraph = await resolvePaneGraph(opts.apiUrl, paneId);
    results.push({
      plugin_id: pluginId,
      delivery_mode:
        pluginId === "scientific-dual-delta" || pluginId === "butterchurn"
          ? "dual_mixed"
          : "capture_replay",
      case_id: "C3",
      selected_source: "replay:cap_A->cap_B",
      preset_or_config:
        pluginId === "butterchurn"
          ? (butterchurnPresets[0] ?? "default")
          : "n/a",
      active_pixel_diff_pct_1s: activeSample.pixelDiffPct,
      contrast_pixel_diff_pct: contrastDiffPct,
      contrast_dom_changed:
        activeSample.afterUi.inlineSummary !== contrastUi.inlineSummary,
      ui_active: activeSample.afterUi,
      ui_contrast: contrastUi,
      graph_topics_before: preGraph.topics,
      graph_topics_contrast: contrastGraph.topics,
      evaluation: evaluateChecks([
        check(
          "delivery_forwarded",
          preGraph.topics.every((t) => t.data_forwarded > 0),
          `fwd=${preGraph.topics.map((t) => t.forwarded).join(",")}`,
        ),
        check(
          "active_header",
          activeSample.afterUi.headerState === "active",
          `got ${activeSample.afterUi.headerState}`,
        ),
        check(
          "contrast_change",
          (contrastDiffPct ?? 0) > 0 ||
            activeSample.afterUi.inlineSummary !== contrastUi.inlineSummary,
          `diff=${contrastDiffPct}%`,
        ),
      ]),
    });

    // Rebind cap_A for C4 (Pause) + C5 (Natural EOF) + F06 (Butterchurn refresh after EOF)
    await bindCapturePlugin(
      page,
      pane,
      paneId,
      pluginId,
      capA,
      capB,
      "3.0",
      opts.apiUrl,
    );
    await pane.getByTestId(`pane-speed-${paneId}`).selectOption("2");
    await waitForPaneDelivery(
      opts.apiUrl,
      paneId,
      requiredSlotKeysForPlugin(pluginId),
    );
    await waitMs(1400);
    await pane.getByTestId(`pane-pause-${paneId}`).click();
    await waitMs(350);
    const paused = await measureStageWindow(pane, paneId, 1000);
    results.push({
      plugin_id: pluginId,
      delivery_mode: "capture_replay",
      case_id: "C4",
      selected_source: "replay:cap_A",
      pixel_diff_pct_1s: paused.pixelDiffPct,
      ui: paused.afterUi,
      evaluation: evaluateChecks([
        check(
          "header_paused",
          paused.afterUi.headerState === "paused",
          `got ${paused.afterUi.headerState}`,
        ),
        check(
          "inactive_banner",
          Boolean(paused.afterUi.inactiveBanner),
          "missing banner",
        ),
        check(
          "zero_motion",
          paused.pixelDiffPct === 0,
          `diff=${paused.pixelDiffPct}%`,
        ),
      ]),
    });

    await pane.getByTestId(`pane-pause-${paneId}`).click();
    const loopCheckbox = pane
      .locator(`[data-testid='pane-playback-${paneId}'] input[type='checkbox']`)
      .first();
    if (await loopCheckbox.isChecked()) await loopCheckbox.uncheck();
    await pane.getByTestId(`pane-restart-${paneId}`).click();
    await waitMs(2400);
    const c5Quiesce = await measureStageWindow(pane, paneId, 1000);
    const c5Graph = await resolvePaneGraph(opts.apiUrl, paneId);
    await waitMs(2800);
    const c5At5s = await measureStageWindow(pane, paneId, 1000);
    const c5At10s = opts.quick
      ? null
      : (await waitMs(3500), await measureStageWindow(pane, paneId, 1000));
    results.push({
      plugin_id: pluginId,
      delivery_mode: "capture_replay",
      case_id: "C5",
      selected_source: "replay:cap_A(loop=false,2x,0..3s)",
      pixel_diff_pct_quiesce: c5Quiesce.pixelDiffPct,
      pixel_diff_pct_5s: c5At5s.pixelDiffPct,
      pixel_diff_pct_10s: c5At10s?.pixelDiffPct ?? null,
      ui_quiesce: c5Quiesce.afterUi,
      ui_5s: c5At5s.afterUi,
      ui_10s: c5At10s?.afterUi ?? null,
      graph_topics: c5Graph.topics,
      evaluation: evaluateChecks([
        check(
          "delivery_forwarded",
          c5Graph.topics.every((t) => t.data_forwarded > 0),
          `fwd=${c5Graph.topics.map((t) => t.forwarded).join(",")}`,
        ),
        check(
          "header_ended",
          c5At5s.afterUi.headerState === "ended",
          `got ${c5At5s.afterUi.headerState}`,
        ),
        check(
          "inactive_banner",
          Boolean(c5At5s.afterUi.inactiveBanner),
          "missing banner",
        ),
        check(
          "zero_motion_5s",
          c5At5s.pixelDiffPct === 0,
          `diff5s=${c5At5s.pixelDiffPct}%`,
        ),
        ...(c5At10s
          ? [
              check(
                "zero_motion_10s",
                c5At10s.pixelDiffPct === 0,
                `diff10s=${c5At10s.pixelDiffPct}%`,
              ),
            ]
          : []),
      ]),
    });

    if (pluginId === "butterchurn") {
      await page.getByTestId("refresh-sources-btn").click();
      await waitMs(400);
      const afterRefresh = await measureStageWindow(pane, paneId, 1000);
      results.push({
        plugin_id: "butterchurn",
        delivery_mode: "capture_replay",
        case_id: "F06_refresh_after_eof",
        selected_source: "replay:cap_A(ended)+refresh",
        pixel_diff_pct_1s: afterRefresh.pixelDiffPct,
        ui: afterRefresh.afterUi,
        evaluation: evaluateChecks([
          check(
            "stays_ended",
            afterRefresh.afterUi.headerState === "ended",
            `got ${afterRefresh.afterUi.headerState}`,
          ),
          check(
            "inactive_banner",
            Boolean(afterRefresh.afterUi.inactiveBanner),
            "missing banner",
          ),
          check(
            "zero_motion",
            afterRefresh.pixelDiffPct === 0,
            `diff=${afterRefresh.pixelDiffPct}%`,
          ),
        ]),
      });
    }
  }
  return butterchurnPresets;
}

function apiUrlOr(opts) {
  return opts.apiUrl;
}

async function runC6ReplaySilent(page, opts, capA, capB, results) {
  for (const pluginId of [
    "scientific-waveform",
    "scientific-spectrogram",
    "scientific-dual-delta",
  ]) {
    await stopAllSessions(opts.apiUrl, page);
    const { pane, paneId } = await addSinglePane(page, pluginId);
    await bindCapturePlugin(
      page,
      pane,
      paneId,
      pluginId,
      capA,
      capB,
      "3.0",
      opts.apiUrl,
    );
    const loopCheckbox = pane
      .locator(`[data-testid='pane-playback-${paneId}'] input[type='checkbox']`)
      .first();
    if (!(await loopCheckbox.isChecked())) await loopCheckbox.check();
    await pane.getByTestId(`pane-speed-${paneId}`).selectOption("2");
    const preGraph = await waitForPaneDelivery(
      opts.apiUrl,
      paneId,
      requiredSlotKeysForPlugin(pluginId),
    );
    await waitMs(2400);
    const active = await measureStageWindow(pane, paneId, 1000);

    // Loop a proven bounded window. The gate suppresses loop-wrap resets, so
    // this remains silent source loss rather than replay EOF or Pause.
    const cutoffGraph = await waitForPaneDelivery(
      opts.apiUrl,
      paneId,
      requiredSlotKeysForPlugin(pluginId),
    );
    const upstreamKeys = defaultUpstreamTopics(cutoffGraph);
    for (const k of upstreamKeys) {
      await apiJson(
        opts.apiUrl,
        `/api/_diag/topic/${encodeURIComponent(k)}/hold`,
        "POST",
      );
    }
    await waitMs(700);
    const q = await measureStageWindow(pane, paneId, 1000);
    await waitMs(4800); // >6.5s total after hold so stale transition is settled before shot1
    const at5s = await measureStageWindow(pane, paneId, 1000);
    const checkpoint5Graph = await resolvePaneGraph(opts.apiUrl, paneId);
    const at10s = opts.quick
      ? null
      : (await waitMs(3500), await measureStageWindow(pane, paneId, 1000));
    const afterGraph = await resolvePaneGraph(opts.apiUrl, paneId);
    const heldTopics = afterGraph.topics.filter((t) =>
      upstreamKeys.includes(t.stream_output_key),
    );
    results.push({
      plugin_id: pluginId,
      delivery_mode: "capture_replay",
      case_id: "C6",
      selected_source:
        pluginId === "scientific-dual-delta"
          ? "dual:cap_A+cap_B(held_silent)"
          : "replay:cap_A(held_silent)",
      active_pixel_diff_pct_1s: active.pixelDiffPct,
      pixel_diff_pct_quiesce: q.pixelDiffPct,
      pixel_diff_pct_5s: at5s.pixelDiffPct,
      pixel_diff_pct_10s: at10s?.pixelDiffPct ?? null,
      ui_5s: at5s.afterUi,
      ui_10s: at10s?.afterUi ?? null,
      graph_topics: heldTopics,
      graph_before_cutoff: cutoffGraph,
      checkpoint_5s_graph: checkpoint5Graph,
      checkpoint_10s_graph: afterGraph,
      measurement_windows_driver_ms: [
        at5s.windowStartDriverMs,
        at5s.windowEndDriverMs,
        at10s?.windowStartDriverMs ?? null,
        at10s?.windowEndDriverMs ?? null,
      ],
      evaluation: evaluateChecks([
        check(
          "delivery_forwarded",
          preGraph.topics.every((t) => t.data_forwarded > 0),
          "no pre-cutoff frames",
        ),
        check(
          "active_before",
          active.afterUi.headerState === "active",
          `got ${active.afterUi.headerState}`,
        ),
        check(
          "zero_fwd_after_stop",
          heldTopics.every((t) => t.data_forwarded_after_stop === 0),
          "forwarded after stop",
        ),
        check(
          "dropped_after_stop",
          heldTopics.some((t) => t.data_dropped_after_stop > 0),
          "no upstream drops",
        ),
        check(
          "header_stale_5s",
          at5s.afterUi.headerState === "stale",
          `got ${at5s.afterUi.headerState}`,
        ),
        check(
          "stale_pill_5s",
          Boolean(at5s.afterUi.stalePill),
          "missing stale pill",
        ),
        check(
          "inactive_banner_5s",
          Boolean(at5s.afterUi.inactiveBanner),
          "missing banner",
        ),
        check(
          "zero_motion_5s",
          at5s.pixelDiffPct === 0,
          `diff5s=${at5s.pixelDiffPct}%`,
        ),
        ...(at10s
          ? [
              check(
                "zero_motion_10s",
                at10s.pixelDiffPct === 0,
                `diff10s=${at10s.pixelDiffPct}%`,
              ),
            ]
          : []),
      ]),
    });
  }
}

async function runLiveC6C7aC8(page, opts, results) {
  for (const pluginId of [
    "raw-stream",
    "butterchurn",
    "scientific-psd-bands",
  ]) {
    await stopAllSessions(opts.apiUrl, page);
    await apiJson(opts.apiUrl, "/api/_diag/live/configure", "POST", {
      capture_alias: "cap_A",
      start_seconds: 0.0,
      end_seconds: null,
      start_held: false,
      speed: 1.0,
      loop: true,
    });
    await apiJson(opts.apiUrl, "/api/sessions", "POST", {
      device_id: "diag-recorded-ms03",
    });
    await waitMs(400);
    await page.getByTestId("refresh-sources-btn").click();
    await waitMs(200);
    const { pane, paneId } = await addSinglePane(page, pluginId);
    await pane.getByTestId(`pane-source-${paneId}`).selectOption("live");
    if (pluginId === "butterchurn") {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-right`)
        .selectOption("live");
    }
    const preGraph = await waitForPaneDelivery(
      opts.apiUrl,
      paneId,
      requiredSlotKeysForPlugin(pluginId),
    );
    await waitMs(2200);
    const active = await measureStageWindow(pane, paneId, 1000);

    const holdInfo = await apiJson(opts.apiUrl, "/api/_diag/live/hold", "POST");
    await waitMs(800);
    const q = await measureStageWindow(pane, paneId, 1000);
    await waitMs(4100);
    const at5s = await measureStageWindow(pane, paneId, 1000);
    await waitMs(3200);
    const at10s = await measureStageWindow(pane, paneId, 1000);
    const beforeTimeout = await resolvePaneGraph(opts.apiUrl, paneId);
    let postTimeout = null;
    if (!opts.quick && pluginId === "butterchurn") {
      await waitMs(5600);
      postTimeout = await measureStageWindow(pane, paneId, 1000);
    }
    results.push({
      plugin_id: pluginId,
      delivery_mode: "live_substitute",
      case_id: "C6",
      selected_source: "live_sub:cap_A",
      t_source_stop_ms: holdInfo.t_source_stop_ms,
      active_pixel_diff_pct_1s: active.pixelDiffPct,
      pixel_diff_pct_5s: at5s.pixelDiffPct,
      pixel_diff_pct_10s: at10s.pixelDiffPct,
      pixel_diff_pct_post_timeout: postTimeout?.pixelDiffPct ?? null,
      ui_5s: at5s.afterUi,
      ui_10s: at10s.afterUi,
      ui_post_timeout: postTimeout?.afterUi ?? null,
      live_status_before_timeout: beforeTimeout.live_adapter?.status,
      graph_topics: beforeTimeout.topics,
      evaluation: evaluateChecks([
        check(
          "delivery_forwarded",
          preGraph.topics.every((t) => t.data_forwarded > 0),
          "no pre-stop frames",
        ),
        check(
          "live_held_silent_lt15s",
          beforeTimeout.live_adapter?.status === "held_silent",
          String(beforeTimeout.live_adapter?.status),
        ),
        check(
          "header_stale_5s",
          at5s.afterUi.headerState === "stale",
          `got ${at5s.afterUi.headerState}`,
        ),
        check(
          "zero_motion_5s",
          at5s.pixelDiffPct === 0,
          `diff5s=${at5s.pixelDiffPct}%`,
        ),
        check(
          "zero_motion_10s",
          at10s.pixelDiffPct === 0,
          `diff10s=${at10s.pixelDiffPct}%`,
        ),
        ...(postTimeout
          ? [
              check(
                "zero_motion_post_timeout",
                postTimeout.pixelDiffPct === 0,
                `diff=${postTimeout.pixelDiffPct}%`,
              ),
            ]
          : []),
      ]),
    });

    if (pluginId !== "butterchurn") {
      await apiJson(opts.apiUrl, "/api/_diag/live/resume", "POST");
      await waitMs(1600);
      const resumed = await measureStageWindow(pane, paneId, 1000);
      if (pluginId === "raw-stream") {
        await apiJson(opts.apiUrl, "/api/_diag/live/disconnect", "POST");
      } else {
        await apiJson(opts.apiUrl, "/api/_diag/live/error", "POST", {
          message: "diag_injected_live_error",
        });
      }
      await waitMs(600);
      const term = await measureStageWindow(pane, paneId, 1000);
      results.push({
        plugin_id: pluginId,
        delivery_mode: "live_substitute",
        case_id: "C7a+C8",
        resumed_active_diff_pct: resumed.pixelDiffPct,
        resumed_ui: resumed.afterUi,
        terminal_diff_pct: term.pixelDiffPct,
        terminal_ui: term.afterUi,
        evaluation: evaluateChecks([
          check(
            "resumed_active",
            resumed.afterUi.headerState === "active" &&
              !resumed.afterUi.inactiveBanner,
            String(resumed.afterUi.headerState),
          ),
          check(
            "resumed_motion",
            (resumed.pixelDiffPct ?? 0) > 0,
            `diff=${resumed.pixelDiffPct}%`,
          ),
          check(
            "terminal_inactive",
            term.afterUi.headerState === "ended" &&
              Boolean(term.afterUi.inactiveBanner),
            String(term.afterUi.headerState),
          ),
          check(
            "terminal_zero_motion",
            term.pixelDiffPct === 0,
            `diff=${term.pixelDiffPct}%`,
          ),
        ]),
      });
    }
  }
}

async function runRow32AndC7bAndPreset2(page, opts, capA, presets, results) {
  // Repaired Row 32 (C7a): resolve exact pane's welch_psd upstream replay topic via resolvePaneGraph
  await stopAllSessions(opts.apiUrl, page);
  {
    const { pane, paneId } = await addSinglePane(page, "scientific-psd-bands");
    await pane.getByTestId(`pane-source-${paneId}`).selectOption(capA);
    await waitForPaneDelivery(opts.apiUrl, paneId, ["slot:spectrum"]);
    await waitMs(1600);
    const graphBefore = await resolvePaneGraph(opts.apiUrl, paneId);
    const specEntry = graphBefore.bySlot["slot:spectrum"];
    const upstreamKey = specEntry?.upstreams?.[0]?.stream_output_key ?? null;
    const txKey = specEntry?.stream_output_key ?? null;
    const activeUi = await readPaneUiState(pane, paneId);

    if (upstreamKey) {
      await apiJson(
        opts.apiUrl,
        `/api/_diag/topic/${encodeURIComponent(upstreamKey)}/terminate`,
        "POST",
        {
          terminal_kind: "ended",
          reason: "capture_eof",
        },
      );
      await waitMs(600);
    }
    const afterRawTerm = await measureStageWindow(pane, paneId, 1000);
    const graphAfter = await resolvePaneGraph(opts.apiUrl, paneId);
    const upstreamAfter = graphAfter.topics.find(
      (t) => t.stream_output_key === upstreamKey,
    );
    results.push({
      plugin_id: "scientific-psd-bands",
      delivery_mode: "capture_replay",
      case_id: "C7a",
      selected_source: "replay:cap_A(latched_raw_eof)",
      upstream_key: upstreamKey,
      tx_key: txKey,
      pixel_diff_pct_1s: afterRawTerm.pixelDiffPct,
      ui_before: activeUi,
      ui: afterRawTerm.afterUi,
      graph_topics: graphAfter.topics,
      evaluation: evaluateChecks([
        check(
          "resolved_upstream",
          Boolean(upstreamKey),
          "missing upstream key",
        ),
        check(
          "upstream_forwarded",
          (specEntry?.upstreams?.[0]?.data_forwarded ?? 0) > 0,
          "no upstream frames",
        ),
        check(
          "upstream_zero_after_stop",
          upstreamAfter?.data_forwarded_after_stop === 0,
          `after=${upstreamAfter?.forwarded_after_stop}`,
        ),
        check(
          "header_ended",
          afterRawTerm.afterUi.headerState === "ended",
          `got ${afterRawTerm.afterUi.headerState}`,
        ),
        check(
          "inactive_banner",
          Boolean(afterRawTerm.afterUi.inactiveBanner),
          "missing banner",
        ),
        check(
          "inline_ended",
          afterRawTerm.afterUi.inlineSummary.includes("State: ended"),
          afterRawTerm.afterUi.inlineSummary,
        ),
        check(
          "zero_motion",
          afterRawTerm.pixelDiffPct === 0,
          `diff=${afterRawTerm.pixelDiffPct}%`,
        ),
      ]),
    });
  }

  // C7b owns a fresh source/transform graph; C7a's latched source is not reused.
  await stopAllSessions(opts.apiUrl, page);
  {
    const { pane, paneId } = await addSinglePane(page, "scientific-psd-bands");
    await pane.getByTestId(`pane-source-${paneId}`).selectOption(capA);
    const freshGraph = await waitForPaneDelivery(opts.apiUrl, paneId, [
      "slot:spectrum",
    ]);
    const txKey = freshGraph.bySlot["slot:spectrum"]?.stream_output_key;
    if (!txKey) throw new Error("Missing C7b pane transform topic");
    await apiJson(
      opts.apiUrl,
      `/api/_diag/topic/${encodeURIComponent(txKey)}/terminate`,
      "POST",
      {
        terminal_kind: "ended",
        reason: "transform_closed",
      },
    );
    await waitMs(500);
    const afterTxTerm = await measureStageWindow(pane, paneId, 1000);
    results.push({
      plugin_id: "scientific-psd-bands",
      delivery_mode: "capture_replay",
      case_id: "C7b",
      selected_source: "tx:direct_terminate",
      tx_key: txKey,
      pixel_diff_pct_1s: afterTxTerm.pixelDiffPct,
      ui: afterTxTerm.afterUi,
      evaluation: evaluateChecks([
        check(
          "header_terminal",
          afterTxTerm.afterUi.headerState === "ended" ||
            afterTxTerm.afterUi.headerState === "gapped",
          `got ${afterTxTerm.afterUi.headerState}`,
        ),
        check(
          "inactive_banner",
          Boolean(afterTxTerm.afterUi.inactiveBanner),
          "missing banner",
        ),
        check(
          "zero_motion",
          afterTxTerm.pixelDiffPct === 0,
          `diff=${afterTxTerm.pixelDiffPct}%`,
        ),
      ]),
    });
  }

  if (presets.length >= 2) {
    await stopAllSessions(opts.apiUrl, page);
    const { pane, paneId } = await addSinglePane(page, "butterchurn");
    await pane.getByTestId(`pane-source-${paneId}`).selectOption(capA);
    await pane
      .locator("[data-testid='butterchurn-preset-select']")
      .selectOption(presets[1]);
    await waitForPaneDelivery(opts.apiUrl, paneId, ["slot:left", "slot:right"]);
    await waitMs(1500);
    const active = await measureStageWindow(pane, paneId, 1000);
    const graph = await resolvePaneGraph(opts.apiUrl, paneId);
    for (const k of defaultUpstreamTopics(graph)) {
      await apiJson(
        opts.apiUrl,
        `/api/_diag/topic/${encodeURIComponent(k)}/hold`,
        "POST",
      );
    }
    await waitMs(5500);
    const stale = await measureStageWindow(pane, paneId, 1000);
    results.push({
      plugin_id: "butterchurn",
      delivery_mode: "capture_replay",
      case_id: "C3+C6_preset2",
      preset_or_config: presets[1],
      active_pixel_diff_pct_1s: active.pixelDiffPct,
      stale_5s_pixel_diff_pct_1s: stale.pixelDiffPct,
      ui_5s: stale.afterUi,
      evaluation: evaluateChecks([
        check(
          "active_animates",
          (active.pixelDiffPct ?? 0) > 0,
          `diff=${active.pixelDiffPct}%`,
        ),
        check(
          "header_stale",
          stale.afterUi.headerState === "stale",
          `got ${stale.afterUi.headerState}`,
        ),
        check(
          "zero_motion_5s",
          stale.pixelDiffPct === 0,
          `diff5s=${stale.pixelDiffPct}%`,
        ),
      ]),
    });
  }
}

async function runC9BothDirectionsAndF05F07(page, opts, capA, capB, results) {
  for (const pluginId of ["butterchurn", "scientific-dual-delta"]) {
    await stopAllSessions(opts.apiUrl, page);
    const { pane, paneId } = await addSinglePane(page, pluginId);
    await pane.getByTestId(`pane-source-${paneId}`).selectOption(capA);
    const slotAKey = pluginId === "butterchurn" ? "slot:left" : "slot:traceA";
    const slotBKey = pluginId === "butterchurn" ? "slot:right" : "slot:traceB";
    if (pluginId === "butterchurn") {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-right`)
        .selectOption(capB);
    } else {
      await pane
        .getByTestId(`pane-slot-source-${paneId}-slotB`)
        .selectOption(capB);
    }
    const gStart = await waitForPaneDelivery(opts.apiUrl, paneId, [
      slotAKey,
      slotBKey,
    ]);
    await waitMs(1600);
    const topicAKey = gStart.bySlot[slotAKey]?.stream_output_key;
    const topicBKey = gStart.bySlot[slotBKey]?.stream_output_key;

    // Direction A: hold slotA/left while slotB/right continues
    const bBefore =
      (await resolvePaneGraph(opts.apiUrl, paneId)).bySlot[slotBKey]?.topic
        ?.data_forwarded ?? 0;
    await apiJson(
      opts.apiUrl,
      `/api/_diag/topic/${encodeURIComponent(topicAKey)}/hold`,
      "POST",
    );
    await waitMs(5600);
    const dirA = await measureStageWindow(pane, paneId, 1000);
    const gDirA = await resolvePaneGraph(opts.apiUrl, paneId);
    const topicAAfter = gDirA.bySlot[slotAKey]?.topic;
    const topicBAfter = gDirA.bySlot[slotBKey]?.topic;

    // Recover A, then Direction B: hold slotB/right while slotA/left continues
    await apiJson(
      opts.apiUrl,
      `/api/_diag/topic/${encodeURIComponent(topicAKey)}/resume`,
      "POST",
    );
    await waitMs(1400);
    const aBefore =
      (await resolvePaneGraph(opts.apiUrl, paneId)).bySlot[slotAKey]?.topic
        ?.data_forwarded ?? 0;
    await apiJson(
      opts.apiUrl,
      `/api/_diag/topic/${encodeURIComponent(topicBKey)}/hold`,
      "POST",
    );
    await waitMs(5600);
    const dirB = await measureStageWindow(pane, paneId, 1000);
    const gDirB = await resolvePaneGraph(opts.apiUrl, paneId);
    const topicADirB = gDirB.bySlot[slotAKey]?.topic;
    const topicBDirB = gDirB.bySlot[slotBKey]?.topic;

    // Both stopped
    await apiJson(
      opts.apiUrl,
      `/api/_diag/topic/${encodeURIComponent(topicAKey)}/hold`,
      "POST",
    );
    await waitMs(5600);
    const both = await measureStageWindow(pane, paneId, 1000);

    results.push({
      plugin_id: pluginId,
      delivery_mode: "dual_mixed",
      case_id: "C9_both_directions",
      selected_source: "dual:cap_A+cap_B",
      dirA_pixel_diff_pct_1s: dirA.pixelDiffPct,
      dirA_ui: dirA.afterUi,
      dirB_pixel_diff_pct_1s: dirB.pixelDiffPct,
      dirB_ui: dirB.afterUi,
      both_pixel_diff_pct_1s: both.pixelDiffPct,
      both_ui: both.afterUi,
      evaluation: evaluateChecks([
        check(
          "dirA_stopped_zero_fwd",
          topicAAfter?.data_forwarded_after_stop === 0 &&
            (topicAAfter?.data_dropped_after_stop ?? 0) > 0,
          JSON.stringify(topicAAfter),
        ),
        check(
          "dirA_sibling_kept_flowing",
          (topicBAfter?.data_forwarded ?? 0) > bBefore,
          `${bBefore}->${topicBAfter?.forwarded}`,
        ),
        check(
          "dirA_partial_loss_ui",
          dirA.afterUi.headerState === "partial loss" &&
            Boolean(dirA.afterUi.stalePill),
          String(dirA.afterUi.headerState),
        ),
        check(
          "dirA_zero_motion",
          dirA.pixelDiffPct === 0,
          `diff=${dirA.pixelDiffPct}%`,
        ),
        check(
          "dirB_stopped_zero_fwd",
          topicBDirB?.data_forwarded_after_stop === 0 &&
            (topicBDirB?.data_dropped_after_stop ?? 0) > 0,
          JSON.stringify(topicBDirB),
        ),
        check(
          "dirB_sibling_kept_flowing",
          (topicADirB?.data_forwarded ?? 0) > aBefore,
          `${aBefore}->${topicADirB?.forwarded}`,
        ),
        check(
          "dirB_partial_loss_ui",
          dirB.afterUi.headerState === "partial loss" &&
            Boolean(dirB.afterUi.stalePill),
          String(dirB.afterUi.headerState),
        ),
        check(
          "dirB_zero_motion",
          dirB.pixelDiffPct === 0,
          `diff=${dirB.pixelDiffPct}%`,
        ),
        check(
          "both_stale_ui",
          both.afterUi.headerState === "stale" && both.pixelDiffPct === 0,
          String(both.afterUi.headerState),
        ),
      ]),
    });
  }

  // F05: Dual Delta slotA=live(start_held, never sends) while slotB=cap_B continues >5.5s
  await stopAllSessions(opts.apiUrl, page);
  {
    await apiJson(opts.apiUrl, "/api/_diag/live/configure", "POST", {
      capture_alias: "cap_A",
      start_held: true,
      speed: 1.0,
      loop: true,
    });
    await apiJson(opts.apiUrl, "/api/sessions", "POST", {
      device_id: "diag-recorded-ms03",
    });
    await waitMs(350);
    await page.getByTestId("refresh-sources-btn").click();
    await waitMs(200);
    const { pane, paneId } = await addSinglePane(page, "scientific-dual-delta");
    await pane.getByTestId(`pane-source-${paneId}`).selectOption("live");
    await pane
      .getByTestId(`pane-slot-source-${paneId}-slotB`)
      .selectOption(capB);
    await waitForPaneDelivery(opts.apiUrl, paneId, ["slot:traceB"]);
    await waitMs(5800);
    const f05 = await measureStageWindow(pane, paneId, 1000);
    const f05Graph = await resolvePaneGraph(opts.apiUrl, paneId);
    const topicA = f05Graph.bySlot["slot:traceA"]?.topic;
    const topicB = f05Graph.bySlot["slot:traceB"]?.topic;
    results.push({
      plugin_id: "scientific-dual-delta",
      delivery_mode: "dual_mixed",
      case_id: "F05_never_A_streaming_B",
      selected_source: "live_sub:cap_A(start_held)+cap_B",
      pixel_diff_pct_1s: f05.pixelDiffPct,
      ui: f05.afterUi,
      graph_topics: f05Graph.topics,
      evaluation: evaluateChecks([
        check(
          "A_never_forwarded",
          (topicA?.data_forwarded ?? 0) === 0,
          `A.fwd=${topicA?.forwarded}`,
        ),
        check(
          "B_kept_forwarded",
          (topicB?.data_forwarded ?? 0) > 0,
          `B.fwd=${topicB?.forwarded}`,
        ),
        check(
          "header_partial_loss",
          f05.afterUi.headerState === "partial loss",
          `got ${f05.afterUi.headerState}`,
        ),
        check(
          "inactive_banner",
          Boolean(f05.afterUi.inactiveBanner?.includes("traceA")),
          String(f05.afterUi.inactiveBanner),
        ),
        check(
          "zero_motion",
          f05.pixelDiffPct === 0,
          `diff=${f05.pixelDiffPct}%`,
        ),
      ]),
    });
  }

  // F07: Dual Delta under fixed_range_mean stays active with A:cached (static) after slotA EOF while live slotB flows, then stopping slotB triggers ended
  await stopAllSessions(opts.apiUrl, page);
  {
    await apiJson(opts.apiUrl, "/api/_diag/live/configure", "POST", {
      capture_alias: "cap_B",
      start_seconds: 0.0,
      end_seconds: null,
      start_held: false,
      speed: 1.0,
      loop: true,
    });
    const sess = await apiJson(opts.apiUrl, "/api/sessions", "POST", {
      device_id: "diag-recorded-ms03",
    });
    await waitMs(350);
    await page.getByTestId("refresh-sources-btn").click();
    await waitMs(200);
    const { pane, paneId } = await addSinglePane(page, "scientific-dual-delta");
    await pane.getByTestId(`pane-settings-btn-${paneId}`).click();
    await pane
      .locator(`#viz-cfg-${paneId}-baselinePolicy`)
      .selectOption("fixed_range_mean");
    await pane.getByTestId(`pane-source-${paneId}`).selectOption(capA);
    await pane.getByTestId(`pane-end-${paneId}`).fill("3.0");
    const loopBox = pane
      .locator(`[data-testid='pane-playback-${paneId}'] input[type='checkbox']`)
      .first();
    if (await loopBox.isChecked()) await loopBox.uncheck();
    await pane.getByTestId(`pane-speed-${paneId}`).selectOption("2");
    await pane
      .getByTestId(`pane-slot-source-${paneId}-slotB`)
      .selectOption("live");

    await waitForPaneDelivery(opts.apiUrl, paneId, [
      "slot:traceA",
      "slot:traceB",
      "tx:dual_delta",
    ]);
    await waitMs(3200); // wait past 1.5s cap_A 2x EOF
    const cachedStaticVisible = (
      await pane
        .locator("[data-testid=plugin-scientific-dual-delta]")
        .textContent()
    ).includes("A:cached (static)");
    const cacheGraphBefore = await resolvePaneGraph(opts.apiUrl, paneId);
    const whileCached = await measureStageWindow(pane, paneId, 1000);
    const cacheGraphAfter = await resolvePaneGraph(opts.apiUrl, paneId);
    await apiJson(opts.apiUrl, `/api/sessions/${sess.id}/stop`, "POST");
    await waitMs(500);
    const afterBEnd = await measureStageWindow(pane, paneId, 1000);
    results.push({
      plugin_id: "scientific-dual-delta",
      delivery_mode: "dual_mixed",
      case_id: "F07_fixed_range_mean",
      selected_source: "fixed_range_mean:cap_A(eof)+live_sub:cap_B",
      cached_active_ui: whileCached.afterUi,
      cached_graph_before: cacheGraphBefore,
      cached_graph_after: cacheGraphAfter,
      cached_active_diff_pct: whileCached.pixelDiffPct,
      after_target_stop_ui: afterBEnd.afterUi,
      after_target_stop_diff_pct: afterBEnd.pixelDiffPct,
      evaluation: evaluateChecks([
        check(
          "reference_ended",
          cacheGraphAfter.bySlot["slot:traceA"]?.topic?.slot_state === "ended",
          "reference must reach EOF",
        ),
        check(
          "target_data_advances",
          cacheGraphAfter.bySlot["slot:traceB"]?.topic?.data_forwarded >
            cacheGraphBefore.bySlot["slot:traceB"]?.topic?.data_forwarded,
          "target delivery must advance",
        ),
        check(
          "comparison_data_advances",
          cacheGraphAfter.bySlot["tx:dual_delta"]?.topic?.data_forwarded >
            cacheGraphBefore.bySlot["tx:dual_delta"]?.topic?.data_forwarded,
          "derived delivery must advance",
        ),
        check(
          "cached_stays_active",
          whileCached.afterUi.headerState === "active" &&
            !whileCached.afterUi.inactiveBanner,
          String(whileCached.afterUi.headerState),
        ),
        check(
          "inline_cached_static",
          cachedStaticVisible,
          whileCached.afterUi.inlineSummary,
        ),
        check(
          "cached_updates_with_B",
          (whileCached.pixelDiffPct ?? 0) > 0 || whileCached.domChanged,
          `diff=${whileCached.pixelDiffPct}%`,
        ),
        check(
          "target_stop_triggers_ended",
          afterBEnd.afterUi.headerState === "ended" &&
            Boolean(afterBEnd.afterUi.inactiveBanner),
          String(afterBEnd.afterUi.headerState),
        ),
        check(
          "target_stop_zero_motion",
          afterBEnd.pixelDiffPct === 0,
          `diff=${afterBEnd.pixelDiffPct}%`,
        ),
      ]),
    });
  }
}

async function main() {
  const opts = parseArgs(process.argv);
  await stopAllSessions(opts.apiUrl);

  const browser = await chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });

  const page = await browser.newPage({
    viewport: { width: 1400, height: 920 },
  });
  const consoleErrors = [];
  const httpErrors = [];
  const errorBodyReads = [];
  let diagPhase = "startup";
  page.on("console", (msg) => {
    if (msg.type() === "error")
      consoleErrors.push({ phase: diagPhase, text: msg.text() });
  });
  page.on("pageerror", (err) =>
    consoleErrors.push({ phase: diagPhase, text: err.message }),
  );
  page.on("response", (resp) => {
    if (resp.status() >= 400) {
      const record = {
        phase: diagPhase,
        method: resp.request().method(),
        url: resp.url(),
        status: resp.status(),
        request: resp.request().postDataJSON(),
      };
      httpErrors.push(record);
      errorBodyReads.push(
        resp
          .json()
          .then((body) => {
            record.detail = body.detail;
          })
          .catch(() => undefined),
      );
    }
  });

  const results = [];
  const manifest = await apiJson(opts.apiUrl, "/api/_diag/manifest");
  const capA = `capture:${manifest.captures.cap_A.capture_id}`;
  const capB = `capture:${manifest.captures.cap_B.capture_id}`;

  try {
    diagPhase = "openWorkspaceFresh";
    await openWorkspaceFresh(page, opts.uiUrl);
    let presets = [];
    const phases = [
      ["C1_and_C2", () => runC1AndC2(page, opts, results)],
      [
        "ReplayMatrix",
        async () => {
          presets = await runReplayMatrix(page, opts, capA, capB, results);
        },
      ],
      [
        "C6_replay_silent",
        () => runC6ReplaySilent(page, opts, capA, capB, results),
      ],
      ["Live_C6_C7a_C8", () => runLiveC6C7aC8(page, opts, results)],
      [
        "Row32_C7a_C7b_Preset2",
        () => runRow32AndC7bAndPreset2(page, opts, capA, presets, results),
      ],
      [
        "C9_F05_F07",
        () => runC9BothDirectionsAndF05F07(page, opts, capA, capB, results),
      ],
    ];
    if (opts.plugins?.some((plugin) => !ALL_PLUGINS.includes(plugin))) {
      throw new Error("Unknown requested replay plugin");
    }
    const validPhases = new Set(phases.map(([phase]) => phase));
    if (opts.phases?.some((phase) => !validPhases.has(phase))) {
      throw new Error("Unknown requested diagnostic phase");
    }
    for (const [phase, execute] of phases) {
      if (opts.phases && !opts.phases.includes(phase)) continue;
      diagPhase = phase;
      console.log(`Starting ${phase}`);
      await execute();
      console.log(`Completed ${phase}: ${results.length} rows so far`);
    }
  } catch (error) {
    results.push({
      plugin_id: "harness",
      case_id: diagPhase,
      delivery_mode: "n/a",
      evaluation: evaluateChecks([
        check("completed_phase", false, error.message),
      ]),
    });
  } finally {
    diagPhase = "teardown";
    await stopAllSessions(opts.apiUrl, page).catch(() => undefined);
    await browser.close();
  }

  await Promise.all(errorBodyReads);
  const passed = results.filter((r) => r.evaluation?.status === "pass").length;
  const failed = results.filter((r) => r.evaluation?.status === "fail").length;
  const inconclusive = results.filter(
    (r) => r.evaluation?.status === "inconclusive",
  ).length;
  const unexpectedErrors = consoleErrors.length + httpErrors.length;

  const outPath = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        requested_phases: opts.phases ?? "all",
        requested_plugins: opts.plugins ?? "all",
        quick: opts.quick,
        measurement_scope: {
          driver_window_clock:
            "Node performance.now(); distinct from server monotonic and browser arrival clocks",
          server_topic_counters:
            "authoritative from /api/_diag/status TopicGateRecord + LeaseManager",
          browser_arrival_counters:
            "not instrumented in JS beyond DOM state and pixel windows",
        },
        summary: {
          total: results.length,
          passed,
          failed,
          inconclusive,
          unexpected_errors: unexpectedErrors,
        },
        console_errors: consoleErrors,
        http_errors: httpErrors,
        results,
      },
      receiptReplacer,
      2,
    ) + "\n",
    "utf-8",
  );
  console.log(
    `Wrote ${results.length} diagnostic rows to ${outPath} (passed=${passed}, failed=${failed}, inconclusive=${inconclusive}, unexpected_errors=${unexpectedErrors})`,
  );
  if (failed > 0 || inconclusive > 0 || unexpectedErrors > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
