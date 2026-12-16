/**
 * Semantic evaluator, PNG pixel diff, pane-lease graph resolution, and UI helpers
 * for DOE-96 browser diagnostic runner (F08).
 */

import zlib from "node:zlib";

export function decodePngPixels(buf) {
  if (!buf || buf.length < 33) return null;
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatChunks = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const dataStart = pos + 8;
    const dataEnd = dataStart + len;
    if (type === "IHDR") {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      colorType = buf.readUInt8(dataStart + 9);
    } else if (type === "IDAT") {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === "IEND") {
      break;
    }
    pos = dataEnd + 4;
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!width || !height || !bpp || idatChunks.length === 0) return null;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const rowIn = y * (stride + 1);
    const filter = raw[rowIn];
    const rowOut = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const val = raw[rowIn + 1 + x];
      const left = x >= bpp ? out[rowOut + x - bpp] : 0;
      const up = y > 0 ? out[rowOut - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? out[rowOut - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + left) & 0xff;
      else if (filter === 2) recon = (val + up) & 0xff;
      else if (filter === 3) recon = (val + ((left + up) >> 1)) & 0xff;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        const pr = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        recon = (val + pr) & 0xff;
      }
      out[rowOut + x] = recon;
    }
  }
  return { width, height, bpp, pixels: out };
}

export function computePixelDiffPct(bufA, bufB) {
  if (!bufA || !bufB) return null;
  if (Buffer.compare(bufA, bufB) === 0) return 0;
  const a = decodePngPixels(bufA);
  const b = decodePngPixels(bufB);
  if (
    !a ||
    !b ||
    a.width !== b.width ||
    a.height !== b.height ||
    a.bpp !== b.bpp
  ) {
    return null;
  }
  const total = a.width * a.height;
  let changed = 0;
  for (let i = 0; i < total; i += 1) {
    const idx = i * a.bpp;
    if (
      Math.abs(a.pixels[idx] - b.pixels[idx]) > 2 ||
      Math.abs(a.pixels[idx + 1] - b.pixels[idx + 1]) > 2 ||
      Math.abs(a.pixels[idx + 2] - b.pixels[idx + 2]) > 2
    ) {
      changed += 1;
    }
  }
  return Number(((changed / total) * 100).toFixed(3));
}

export async function apiJson(apiUrl, route, method = "GET", body = undefined) {
  const resp = await fetch(`${apiUrl}${route}`, {
    method,
    headers:
      body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await resp.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { raw: text };
  }
  if (!resp.ok) {
    throw new Error(`${method} ${route} -> ${resp.status}: ${text}`);
  }
  return parsed;
}

export async function waitMs(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function clearAllPanes(page) {
  for (let i = 0; i < 12; i += 1) {
    const closeBtns = page.locator("[data-testid^='pane-close-btn-']");
    if ((await closeBtns.count()) === 0) break;
    await closeBtns.first().click();
    await waitMs(150);
  }
}

export async function stopAllSessions(apiUrl, page = null) {
  if (page) {
    await clearAllPanes(page);
    // Pane release is asynchronous. Drain it before reusing transform keys or
    // ending a session that a pending binding request still references.
    for (let i = 0; i < 20; i += 1) {
      const status = await apiJson(apiUrl, "/api/_diag/status");
      if (status.leases.length === 0) break;
      await waitMs(100);
    }
  }
  const runs = await apiJson(apiUrl, "/api/runs");
  for (const r of runs) {
    if (!r.ended_at) {
      await fetch(`${apiUrl}/api/sessions/${r.id}/stop`, {
        method: "POST",
      }).catch(() => undefined);
    }
  }
  await apiJson(apiUrl, "/api/_diag/reset_gates", "POST");
  if (page) {
    // Sessions are stopped outside the dashboard. Refresh its cached catalog
    // before another pane can auto-bind a now-ended live stream.
    await Promise.all([
      page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === "/api/visualization/sources" &&
          response.request().method() === "GET",
      ),
      page.getByTestId("refresh-sources-btn").click(),
    ]);
    await waitMs(100);
  }
}

export function extractTopicSummary(topic, serverNowMs) {
  if (!topic) return null;
  const ageLastPublishMs =
    typeof topic.last_publish_ms === "number" && typeof serverNowMs === "number"
      ? Number((serverNowMs - topic.last_publish_ms).toFixed(3))
      : null;
  return {
    stream_output_key: topic.stream_output_key,
    mode: topic.mode,
    slot_state: topic.slot_state,
    epoch: topic.stream_epoch,
    attempted: topic.attempted,
    forwarded: topic.forwarded,
    dropped: topic.dropped,
    attempted_after_stop: topic.attempted_after_stop,
    forwarded_after_stop: topic.forwarded_after_stop,
    dropped_after_stop: topic.dropped_after_stop,
    data_forwarded: topic.data_forwarded,
    data_forwarded_after_stop: topic.data_forwarded_after_stop,
    data_dropped_after_stop: topic.data_dropped_after_stop,
    last_data_publish_ms: topic.last_data_publish_ms,
    age_since_last_data_ms:
      topic.last_data_publish_ms == null
        ? null
        : serverNowMs - topic.last_data_publish_ms,
    outputs_forwarded: topic.outputs_forwarded,
    last_publish_ms: topic.last_publish_ms,
    t_source_stop_ms: topic.t_source_stop_ms,
    t_terminal_arrival_ms: topic.t_terminal_arrival_ms,
    age_since_last_publish_ms: ageLastPublishMs,
  };
}

/**
 * Resolve ONLY the active leases, transforms, and topics belonging to `paneId`.
 * Never uses global first-topic matching.
 */
export async function resolvePaneGraph(apiUrl, paneId) {
  const status = await apiJson(apiUrl, "/api/_diag/status");
  const topicMap = new Map(
    (status.topics ?? []).map((t) => [t.stream_output_key, t]),
  );
  const txMap = new Map(
    (status.transforms ?? []).map((tx) => [tx.stream_output_key, tx]),
  );
  const paneLeases = (status.leases ?? []).filter((l) => l.pane_id === paneId);

  const bySlot = {};
  const directKeys = new Set();
  const transformKeys = new Set();
  const upstreamKeys = new Set();

  for (const lease of paneLeases) {
    const key = lease.stream_output_key;
    const subKey = lease.subscription_key ?? lease.lease_id;
    const topic = extractTopicSummary(topicMap.get(key), status.server_now_ms);
    const tx = txMap.get(key) ?? null;
    const upstreams = (tx?.upstream_keys ?? []).map((uk) =>
      extractTopicSummary(topicMap.get(uk), status.server_now_ms),
    );
    bySlot[subKey] = {
      lease_id: lease.lease_id,
      resource_kind: lease.resource_kind,
      stream_output_key: key,
      topic,
      transform: tx,
      upstreams,
    };
    if (lease.resource_kind === "transform") {
      transformKeys.add(key);
      for (const uk of tx?.upstream_keys ?? []) upstreamKeys.add(uk);
    } else {
      directKeys.add(key);
      upstreamKeys.add(key);
    }
  }

  return {
    server_now_ms: status.server_now_ms,
    live_adapter: status.live_adapter,
    bySlot,
    directKeys: [...directKeys],
    transformKeys: [...transformKeys],
    upstreamKeys: [...upstreamKeys],
    topics: [...new Set([...directKeys, ...transformKeys, ...upstreamKeys])]
      .map((k) => extractTopicSummary(topicMap.get(k), status.server_now_ms))
      .filter(Boolean),
  };
}

export async function waitForPaneDelivery(
  apiUrl,
  paneId,
  requiredSlots,
  timeoutMs = 8000,
) {
  const deadline = Date.now() + timeoutMs;
  let stableSignature = null;
  let stableSinceMs = 0;
  while (Date.now() < deadline) {
    const graph = await resolvePaneGraph(apiUrl, paneId);
    const ready =
      requiredSlots.length > 0 &&
      graph.topics.length > 0 &&
      requiredSlots.every((slotKey) => {
        const entry = graph.bySlot[slotKey];
        return entry?.topic && entry.topic.data_forwarded > 0;
      });
    const signature = JSON.stringify(
      requiredSlots.map((slot) => [
        slot,
        graph.bySlot[slot]?.lease_id,
        graph.bySlot[slot]?.stream_output_key,
      ]),
    );
    if (!ready || signature !== stableSignature) {
      stableSignature = signature;
      stableSinceMs = Date.now();
    } else if (Date.now() - stableSinceMs >= 450) return graph;
    await waitMs(150);
  }
  const last = await resolvePaneGraph(apiUrl, paneId);
  const counters = Object.fromEntries(
    Object.entries(last.bySlot).map(([key, entry]) => [
      key,
      { data: entry.topic?.data_forwarded, state: entry.topic?.slot_state },
    ]),
  );
  throw new Error(
    `No EEG delivery for pane ${paneId}, required slots: ${requiredSlots.join(", ")}; ${JSON.stringify(counters)}`,
  );
}

export async function readPaneUiState(pane, paneId) {
  const headerState = await pane
    .locator(`[data-testid='pane-state-${paneId}']`)
    .textContent()
    .catch(() => null);
  const stalePillCount = await pane.locator(".viz-stale-pill").count();
  const stalePillText =
    stalePillCount > 0
      ? await pane.locator(".viz-stale-pill").textContent()
      : null;
  const inactiveBannerCount = await pane
    .locator(`[data-testid='pane-inactive-banner-${paneId}']`)
    .count();
  const inactiveBannerText =
    inactiveBannerCount > 0
      ? await pane
          .locator(`[data-testid='pane-inactive-banner-${paneId}']`)
          .textContent()
      : null;
  const stageClass = await pane
    .locator(".viz-pane-stage")
    .getAttribute("class")
    .catch(() => null);
  const belowNoteCount = await pane
    .locator(`[data-testid='pane-below-stage-note-${paneId}']`)
    .count();
  const belowNoteText =
    belowNoteCount > 0
      ? await pane
          .locator(`[data-testid='pane-below-stage-note-${paneId}']`)
          .textContent()
      : null;
  const pluginEl = pane.locator(`[data-testid^='plugin-']`).first();
  const inlineText = ((await pluginEl.textContent().catch(() => "")) ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
  return {
    headerState: headerState?.trim() ?? null,
    stalePill: stalePillText?.trim() ?? null,
    inactiveBanner: inactiveBannerText?.trim() ?? null,
    hasInactiveStageClass: Boolean(
      stageClass && stageClass.includes("viz-pane-stage--inactive"),
    ),
    belowNote: belowNoteText?.trim() ?? null,
    inlineSummary: inlineText,
  };
}

export async function measureStageWindow(pane, paneId, windowMs = 1000) {
  const windowStartDriverMs = performance.now();
  const target = pane.locator(".viz-pane-stage");
  const beforeUi = await readPaneUiState(pane, paneId);
  const shot1 = await target.screenshot({ animations: "allow" });
  await waitMs(windowMs);
  const shot2 = await target.screenshot({ animations: "allow" });
  const afterUi = await readPaneUiState(pane, paneId);
  const pixelDiffPct = computePixelDiffPct(shot1, shot2);
  const domChanged =
    beforeUi.inlineSummary !== afterUi.inlineSummary ||
    beforeUi.headerState !== afterUi.headerState;
  return {
    pixelDiffPct,
    domChanged,
    beforeUi,
    afterUi,
    shot1,
    shot2,
    windowStartDriverMs,
    windowEndDriverMs: performance.now(),
  };
}

export function evaluateChecks(checks) {
  const failed = checks.filter((c) => c.ok === false);
  const inconclusive = checks.filter((c) => c.inconclusive === true);
  let status = checks.length === 0 ? "inconclusive" : "pass";
  if (failed.length > 0) status = "fail";
  else if (inconclusive.length > 0) status = "inconclusive";
  return {
    status,
    checks,
    failure_reasons: failed.map((c) => `${c.name}: ${c.detail}`),
  };
}

export function check(name, ok, detail) {
  return { name, ok: Boolean(ok), detail };
}

/** Keep signal values out of review receipts while preserving technical evidence. */
export function receiptReplacer(key, value) {
  if (key === "inlineSummary") return undefined;
  if (key === "request") return undefined;
  if (
    key === "detail" &&
    ["inline_ended", "inline_cached_static"].includes(this?.name)
  ) {
    return "Private signal summary omitted; state assertion retained.";
  }
  if (key === "failure_reasons" && Array.isArray(value)) {
    return value.map((reason) =>
      reason.replace(
        /^(inline_ended|inline_cached_static):.*$/s,
        "$1: private signal summary omitted",
      ),
    );
  }
  if (
    value &&
    typeof value === "object" &&
    typeof value.inlineSummary === "string"
  ) {
    return {
      ...value,
      inlineState:
        value.inlineSummary.match(/State:\s*([a-z_]+(?:\/[a-z_]+)?)/)?.[1] ??
        null,
      cachedStaticLabel: value.inlineSummary.includes("A:cached (static)"),
    };
  }
  return value;
}
