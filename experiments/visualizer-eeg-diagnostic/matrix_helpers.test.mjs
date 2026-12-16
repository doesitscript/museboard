/** Synthetic F08 regressions; no recordings, browser, or external HTTP. */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateChecks,
  receiptReplacer,
  resolvePaneGraph,
  waitForPaneDelivery,
} from "./matrix_helpers.mjs";

function status(dataForwarded = 0) {
  const topic = (key, n) => ({
    stream_output_key: key,
    forwarded: 20,
    data_forwarded: n,
  });
  return {
    server_now_ms: 1000,
    topics: [
      topic("replay:unrelated", 100),
      topic("replay:current", dataForwarded),
      topic("tx:current", dataForwarded),
    ],
    leases: [
      {
        pane_id: "pane-current",
        subscription_key: "slot:spectrum",
        resource_kind: "transform",
        stream_output_key: "tx:current",
        lease_id: "lease-current",
      },
    ],
    transforms: [
      { stream_output_key: "tx:current", upstream_keys: ["replay:current"] },
    ],
  };
}

test("graph follows the pane's transform upstream rather than an older global topic", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(status(2))),
  );
  const graph = await resolvePaneGraph(
    "http://isolated.invalid",
    "pane-current",
  );
  assert.deepEqual(graph.upstreamKeys, ["replay:current"]);
  assert.equal(graph.bySlot["slot:spectrum"].topic.data_forwarded, 2);
  assert.ok(
    !graph.topics.some(
      (topic) => topic.stream_output_key === "replay:unrelated",
    ),
  );
});

test("status-only delivery cannot satisfy the EEG prerequisite; a later actual frame can", async (t) => {
  let requests = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(status(requests++ ? 1 : 0))),
  );
  const graph = await waitForPaneDelivery(
    "http://isolated.invalid",
    "pane-current",
    ["slot:spectrum"],
    1000,
  );
  assert.ok(requests >= 2);
  assert.equal(graph.bySlot["slot:spectrum"].topic.data_forwarded, 1);
});

test("missing delivery rejects instead of silently returning an empty graph", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(status())),
  );
  await assert.rejects(
    waitForPaneDelivery(
      "http://isolated.invalid",
      "pane-current",
      ["slot:spectrum"],
      1,
    ),
    /No EEG delivery/,
  );
});

test("missing checks are inconclusive and a failed semantic assertion fails the row", () => {
  assert.equal(evaluateChecks([]).status, "inconclusive");
  assert.equal(
    evaluateChecks([{ name: "cutoff", ok: false, detail: "data continued" }])
      .status,
    "fail",
  );
  assert.equal(evaluateChecks([{ name: "cutoff", ok: true }]).status, "pass");
});

test("review serialization omits private summaries while preserving state and failed assertions", () => {
  const original = {
    ui: {
      inlineSummary:
        "private-signal-sentinel State: ended/valid A:cached (static)",
    },
    evaluation: {
      status: "fail",
      checks: [
        { name: "inline_ended", ok: false, detail: "private-signal-sentinel" },
      ],
      failure_reasons: ["inline_ended: private-signal-sentinel"],
    },
    request: { omitted: "private-signal-sentinel" },
    data_forwarded: 17,
  };
  const serialized = JSON.stringify(original, receiptReplacer);
  assert.ok(!serialized.includes("private-signal-sentinel"));
  const safe = JSON.parse(serialized);
  assert.equal(safe.ui.inlineState, "ended/valid");
  assert.equal(safe.ui.cachedStaticLabel, true);
  assert.equal(safe.evaluation.status, "fail");
  assert.equal(safe.evaluation.checks[0].ok, false);
  assert.equal(safe.data_forwarded, 17);
  assert.ok(original.ui.inlineSummary.includes("private-signal-sentinel"));
});
