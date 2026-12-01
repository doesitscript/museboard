import { expect, test, type APIRequestContext } from "@playwright/test";

// TODO N18 (live): repeat with a real MS-03 recording; this seeds a synthetic
// recording through the isolated fixture backend (never hardware or real data).
async function seedSyntheticCapture(
  request: APIRequestContext,
): Promise<string> {
  const session = await request.post("/api/sessions", {
    data: { device_id: "fixture-observations" },
  });
  expect(
    session.status(),
    `POST /api/sessions unexpected status ${String(session.status())}: ${await session.text()}`,
  ).toBe(201);
  const runId = ((await session.json()) as { id: string }).id;
  let captureId: string | null = null;
  try {
    // F21: Wait for the asynchronous fixture session to connect and emit packets
    // before requesting capture creation (prevents 409 not-connected race).
    await expect
      .poll(
        async () => {
          const runResp = await request.get(`/api/runs/${runId}`);
          if (runResp.status() !== 200) return 0;
          return ((await runResp.json()) as { packet_count: number })
            .packet_count;
        },
        { timeout: 10000 },
      )
      .toBeGreaterThan(0);

    const started = await request.post("/api/captures", {
      data: { run_id: runId, mode: "continuous" },
    });
    expect(
      started.status(),
      `POST /api/captures unexpected status ${String(started.status())}: ${await started.text()}`,
    ).toBe(201);
    captureId = ((await started.json()) as { id: string }).id;
    await expect
      .poll(
        async () => {
          const capResp = await request.get(`/api/captures/${captureId ?? ""}`);
          if (capResp.status() !== 200) return 0;
          return ((await capResp.json()) as { sample_count: number })
            .sample_count;
        },
        { timeout: 10000 },
      )
      .toBeGreaterThan(1024);
    return captureId;
  } finally {
    if (captureId !== null) {
      await request
        .post(`/api/captures/${captureId}/stop`)
        .catch(() => undefined);
    }
    await request.post(`/api/sessions/${runId}/stop`).catch(() => undefined);
  }
}

test("Visualization workspace opens plugins 01, 03, 04, 05, replays capture independently and linked, switches sources, triggers GPU eviction/reactivation, and saves/loads/duplicates experiments with 0 console errors", async ({
  page,
  request,
}) => {
  const captureId = await seedSyntheticCapture(request);
  const captureSource = `capture:${captureId}`;
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  await page.goto("/");

  await expect(page.getByTestId("tab-visualization")).toBeVisible();
  await page.getByTestId("tab-visualization").click();
  await expect(page.getByTestId("visualization-workspace")).toBeVisible();

  const firstPane = page.locator("[data-testid^='viz-pane-']").first();
  await expect(firstPane).toBeVisible();
  const firstSource = firstPane.locator("[data-testid^='pane-source-']");
  await expect(
    firstSource.locator("option", { hasText: captureId }),
  ).toHaveCount(1);

  await firstSource.selectOption(captureSource);
  await expect(
    firstPane.getByTestId("plugin-scientific-waveform"),
  ).toBeVisible();

  for (const pluginId of [
    "raw-stream",
    "scientific-spectrogram",
    "scientific-psd-bands",
  ]) {
    await page.getByTestId("add-pane-select").selectOption(pluginId);
    await page.getByTestId("add-pane-btn").click();
  }

  const dockTabs = page.locator(".dv-tab");
  await expect(dockTabs).toHaveCount(4);
  await expect(page.getByTestId("gpu-budget-badge")).toHaveText(
    /WebGL Contexts: [1-6]\/6/,
    { timeout: 5000 },
  );

  // 01 None (Raw Stream) tab
  await dockTabs.nth(1).click();
  const rawPane = page.locator("[data-testid^='viz-pane-']:visible").first();
  await rawPane
    .locator("[data-testid^='pane-source-']")
    .selectOption(captureSource);
  await expect(rawPane.getByTestId("plugin-raw-stream")).toBeVisible();
  await expect(rawPane.getByTestId("plugin-raw-stream")).toContainText("TP9", {
    timeout: 8000,
  });

  await rawPane.locator("[data-testid^='pane-info-btn-']").click();
  const popover = rawPane.locator("[data-testid^='pane-info-popover-']");
  await expect(popover).toBeVisible();
  await expect(popover.locator(".viz-caveat").first()).toContainText("N14");

  await rawPane.locator("[data-testid^='pane-pause-']").click();
  await expect(rawPane.locator("[data-testid^='pane-pause-']")).toHaveText(
    "Resume",
  );
  await rawPane.locator("[data-testid^='pane-pause-']").click();
  await rawPane
    .locator("[data-testid^='pane-group-']")
    .selectOption("group-alpha");

  // 04 Spectrogram tab
  await dockTabs.nth(2).click();
  const specPane = page.locator("[data-testid^='viz-pane-']:visible").first();
  await specPane
    .locator("[data-testid^='pane-source-']")
    .selectOption(captureSource);
  await specPane
    .locator("[data-testid^='pane-channel-']")
    .selectOption("spectral_power_mean");
  await specPane
    .locator("[data-testid^='pane-group-']")
    .selectOption("group-alpha");
  await expect(
    specPane.getByTestId("plugin-scientific-spectrogram"),
  ).toBeVisible();

  // 05 PSD & 5-Band tab
  await dockTabs.nth(3).click();
  const psdPane = page.locator("[data-testid^='viz-pane-']:visible").first();
  await psdPane
    .locator("[data-testid^='pane-source-']")
    .selectOption(captureSource);
  await expect(
    psdPane.getByTestId("plugin-scientific-psd-bands"),
  ).toBeVisible();
  await expect(
    psdPane.getByTestId("plugin-scientific-psd-bands"),
  ).toContainText("Alpha (8–13 Hz)", { timeout: 12000 });

  // Derived Welch output binding
  await page.getByTestId("refresh-sources-btn").click();
  const derivedOpt = psdPane
    .locator("[data-testid^='pane-source-'] option[value^='derived:']")
    .first();
  await expect(derivedOpt).toHaveAttribute("value", /^derived:/, {
    timeout: 5000,
  });
  const derivedVal = await derivedOpt.getAttribute("value");
  await psdPane
    .locator("[data-testid^='pane-source-']")
    .selectOption(derivedVal ?? "");

  // Save -> Close pane -> Reload -> Duplicate & Vary
  await page.getByTestId("experiment-name-input").fill("E2E Four-Pane Alpha");
  await page.getByTestId("experiment-save-btn").click();
  await expect(page.getByTestId("viz-notice")).toContainText(
    'Saved experiment "E2E Four-Pane Alpha"',
  );

  await psdPane.locator("[data-testid^='pane-close-btn-']").click();
  await expect(page.locator(".dv-tab")).toHaveCount(3);

  await page.getByTestId("experiment-load-btn").click();
  await expect(page.getByTestId("viz-notice")).toContainText(
    'Loaded experiment "E2E Four-Pane Alpha"',
  );
  await expect(page.locator(".dv-tab")).toHaveCount(4);

  await page.getByTestId("experiment-duplicate-btn").click();
  await expect(page.getByTestId("viz-notice")).toContainText(
    "Duplicated experiment",
  );

  // Add 6 more WebGL Waveform panes (> 6 resident cap) to prove LRU hidden eviction + reactivation!
  for (let i = 0; i < 6; i += 1) {
    await page
      .getByTestId("add-pane-select")
      .selectOption("scientific-waveform");
    await page.getByTestId("add-pane-btn").click();
  }
  await expect(page.getByTestId("gpu-budget-badge")).toHaveText(
    /WebGL Contexts: [1-6]\/6/,
  );
  await dockTabs.first().click();
  const activateBtn = page.locator("[data-testid^='pane-activate-']").first();
  await expect(activateBtn).toBeVisible({ timeout: 5000 });
  await activateBtn.click();
  await expect(page.getByTestId("gpu-budget-badge")).toHaveText(
    /WebGL Contexts: [1-6]\/6/,
  );

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

async function assertButterchurnPixelsAndContextRestore(
  pane: ReturnType<import("@playwright/test").Page["locator"]>,
  page: import("@playwright/test").Page,
): Promise<void> {
  await expect
    .poll(
      async () =>
        pane
          .getByTestId("butterchurn-frozen-snapshot")
          .evaluate((el: HTMLCanvasElement) => {
            const ctx = el.getContext("2d");
            if (!ctx || el.width === 0 || el.height === 0) return 0;
            const data = ctx.getImageData(
              0,
              0,
              Math.min(el.width, 64),
              Math.min(el.height, 64),
            ).data;
            let nonZero = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] + data[i + 1] + data[i + 2] > 0) nonZero += 1;
            }
            return nonZero;
          }),
      { timeout: 10000 },
    )
    .toBeGreaterThan(0);

  const restoredNewCanvas = await pane
    .getByTestId("butterchurn-canvas")
    .evaluate(async (oldCanvas: HTMLCanvasElement) => {
      const gl =
        oldCanvas.getContext("webgl2") ?? oldCanvas.getContext("webgl");
      const ext = gl?.getExtension("WEBGL_lose_context");
      if (!ext) return false;
      ext.loseContext();
      await new Promise((r) => setTimeout(r, 150));
      ext.restoreContext();
      await new Promise((r) => setTimeout(r, 150));
      return !oldCanvas.isConnected;
    });
  expect(restoredNewCanvas).toBe(true);
  await expect(pane.getByTestId("butterchurn-canvas")).toBeVisible();
  // Cycle 014 precision check: clear the 2D snapshot canvas after restoration and
  // wait for a fresh post-restoration rendered frame with non-zero RGB pixels.
  await pane
    .getByTestId("butterchurn-frozen-snapshot")
    .evaluate((el: HTMLCanvasElement) => {
      const ctx = el.getContext("2d");
      if (ctx && el.width > 0 && el.height > 0) {
        ctx.clearRect(0, 0, el.width, el.height);
      }
    });
  await expect
    .poll(
      async () =>
        pane
          .getByTestId("butterchurn-frozen-snapshot")
          .evaluate((el: HTMLCanvasElement) => {
            const ctx = el.getContext("2d");
            if (!ctx || el.width <= 0 || el.height <= 0) return 0;
            const data = ctx.getImageData(
              0,
              0,
              Math.min(el.width, 64),
              Math.min(el.height, 64),
            ).data;
            let nonZero = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i] + data[i + 1] + data[i + 2] > 0) nonZero += 1;
            }
            return nonZero;
          }),
      { timeout: 10000 },
    )
    .toBeGreaterThan(0);
  await expect(page.getByTestId("gpu-budget-badge")).toHaveText(
    /WebGL Contexts: [1-6]\/6/,
  );
}

test("Phase 4 Butterchurn runs 2 independent instances alongside Spectrogram and Raw Stream, and isolates a deliberate pane exception cleanly (C2-H)", async ({
  page,
  request,
}) => {
  test.setTimeout(60000);
  const captureId = await seedSyntheticCapture(request);
  const captureSource = `capture:${captureId}`;
  const unexpectedConsoleErrors: string[] = [];
  const unexpectedPageErrors: string[] = [];
  const FAULT_MARKER = "Injected Phase 4 E2E pane fault";

  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.includes(FAULT_MARKER) || text.includes("PaneFaultProbe")) return;
    unexpectedConsoleErrors.push(text);
  });
  page.on("pageerror", (err) => {
    if (err.message.includes(FAULT_MARKER)) return;
    unexpectedPageErrors.push(err.message);
  });

  // Start a live fixture acquisition session so we prove acquisition survives pane fault!
  const sessionResp = await request.post("/api/sessions", {
    data: { device_id: "fixture-observations" },
  });
  expect(sessionResp.status()).toBe(201);
  const liveRunId = ((await sessionResp.json()) as { id: string }).id;

  try {
    await page.goto("/");
    await page.getByTestId("tab-visualization").click();
    await expect(page.getByTestId("visualization-workspace")).toBeVisible();

    // Add 2 independent Butterchurn instances + Spectrogram + Raw Stream
    for (const pluginId of [
      "butterchurn",
      "butterchurn",
      "scientific-spectrogram",
      "raw-stream",
    ]) {
      await page.getByTestId("add-pane-select").selectOption(pluginId);
      await page.getByTestId("add-pane-btn").click();
    }

    const dockTabs = page.locator(".dv-tab");
    await expect(dockTabs).toHaveCount(5);

    // Butterchurn instance 1: bind capture, verify preset catalog, read-only disclosures & RED ⓘ caveats
    await dockTabs.nth(1).click();
    const bcPane1 = page.locator("[data-testid^='viz-pane-']:visible").first();
    await bcPane1
      .locator("[data-testid^='pane-source-']")
      .selectOption(captureSource);
    await expect(bcPane1.getByTestId("plugin-butterchurn")).toBeVisible({
      timeout: 10000,
    });
    const presetSel1 = bcPane1.getByTestId("butterchurn-preset-select");
    await expect(presetSel1.locator("option").first()).toBeAttached({
      timeout: 10000,
    });
    const preset1Initial = await presetSel1.inputValue();

    // F23: Cycle preset on Butterchurn 1 via HUD, then edit SettingsDrawer -> preset must persist!
    await bcPane1.getByTestId("butterchurn-preset-next").click();
    await expect(presetSel1).not.toHaveValue(preset1Initial);
    const preset1Cycled = await presetSel1.inputValue();

    // Open SettingsDrawer -> verify read-only engine-internal disclosure (UD-01a)
    await bcPane1.locator("[data-testid^='pane-settings-btn-']").click();
    const drawer1 = bcPane1.locator("[data-testid^='settings-drawer-']");
    await expect(drawer1).toContainText("Engine-internal behavior (read-only)");
    await expect(drawer1).toContainText("AGC");
    await expect(presetSel1).toHaveValue(preset1Cycled);

    // F24: Independently choose left/right channels & swap via generic controls
    await bcPane1.locator("[data-testid^='pane-channel-']").selectOption("TP9");
    await bcPane1
      .locator("[data-testid^='pane-slot-channel-']")
      .selectOption("TP10");
    await bcPane1.locator("[data-testid^='pane-swap-slots-']").click();
    await expect(bcPane1.locator("[data-testid^='pane-channel-']")).toHaveValue(
      "TP10",
    );
    await expect(
      bcPane1.locator("[data-testid^='pane-slot-channel-']"),
    ).toHaveValue("TP9");

    // F25 + nonblank canvas check: verify live Butterchurn renders nonblank pixels and recovers from WebGL context loss
    await assertButterchurnPixelsAndContextRestore(bcPane1, page);

    // Open ⓘ -> verify concise RED caveats
    await bcPane1.locator("[data-testid^='pane-info-btn-']").click();
    const info1 = bcPane1.locator("[data-testid^='pane-info-popover-']");
    await expect(info1).toBeVisible();
    await expect(info1.locator(".viz-caveat").first()).toContainText("AGC");

    // Butterchurn instance 2: cycle preset independently from instance 1
    await dockTabs.nth(2).click();
    const bcPane2 = page.locator("[data-testid^='viz-pane-']:visible").first();
    await bcPane2
      .locator("[data-testid^='pane-source-']")
      .selectOption(captureSource);
    await expect(bcPane2.getByTestId("plugin-butterchurn")).toBeVisible({
      timeout: 10000,
    });
    await bcPane2.getByTestId("butterchurn-preset-next").click();
    await bcPane2.getByTestId("butterchurn-preset-next").click();
    await expect(
      bcPane2.getByTestId("butterchurn-preset-select"),
    ).not.toHaveValue(preset1Cycled);

    // Verify Spectrogram & Raw Stream tabs render cleanly alongside the 2 Butterchurn panes
    await dockTabs.nth(3).click();
    await expect(
      page
        .locator("[data-testid^='viz-pane-']:visible")
        .first()
        .getByTestId("plugin-scientific-spectrogram"),
    ).toBeVisible();

    await dockTabs.nth(4).click();
    const rawPane = page.locator("[data-testid^='viz-pane-']:visible").first();
    await rawPane
      .locator("[data-testid^='pane-source-']")
      .selectOption(captureSource);
    await expect(rawPane.getByTestId("plugin-raw-stream")).toBeVisible();

    // Dedicated fault-isolation scenario: inject a deliberate exception into Butterchurn pane 2
    await dockTabs.nth(2).click();
    const targetPane = page
      .locator("[data-testid^='viz-pane-']:visible")
      .first();
    await expect(targetPane.getByTestId("plugin-butterchurn")).toBeVisible();
    const targetTestId = await targetPane.getAttribute("data-testid");
    const targetPaneId = (targetTestId ?? "").replace(/^viz-pane-/, "");
    expect(targetPaneId.length).toBeGreaterThan(0);

    const beforeResp = await request.get(`/api/runs/${liveRunId}`);
    expect(beforeResp.status()).toBe(200);
    const beforeCount = ((await beforeResp.json()) as { packet_count: number })
      .packet_count;

    await page.evaluate(
      ({ paneId, message }) => {
        window.dispatchEvent(
          new CustomEvent("museboard:inject-pane-fault", {
            detail: { paneId, message },
          }),
        );
      },
      { paneId: targetPaneId, message: FAULT_MARKER },
    );

    // (a) Specific expected boundary error is caught and rendered in PaneErrorBoundary
    const boundary = page.getByTestId(`pane-error-${targetPaneId}`);
    await expect(boundary).toBeVisible();
    await expect(boundary).toContainText(FAULT_MARKER);

    // (b) Sibling pane (Butterchurn 1) and active acquisition continue cleanly
    await dockTabs.nth(1).click();
    await expect(
      page
        .locator("[data-testid^='viz-pane-']:visible")
        .first()
        .getByTestId("plugin-butterchurn"),
    ).toBeVisible();
    await expect
      .poll(
        async () => {
          const runStatus = await request.get(`/api/runs/${liveRunId}`);
          if (runStatus.status() !== 200) return 0;
          return ((await runStatus.json()) as { packet_count: number })
            .packet_count;
        },
        { timeout: 5000 },
      )
      .toBeGreaterThan(beforeCount);

    // Recover faulted pane via Switch to None (Raw)
    await dockTabs.nth(2).click();
    await boundary
      .getByRole("button", { name: "Switch to None (Raw)" })
      .click();
    await expect(
      page
        .locator("[data-testid^='viz-pane-']:visible")
        .first()
        .getByTestId("plugin-raw-stream"),
    ).toBeVisible();

    // (c) 0 unexpected console/page errors outside the asserted fault-injection boundary
    expect(unexpectedConsoleErrors).toEqual([]);
    expect(unexpectedPageErrors).toEqual([]);
  } finally {
    await request
      .post(`/api/sessions/${liveRunId}/stop`)
      .catch(() => undefined);
  }
});
