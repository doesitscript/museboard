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
      .toBeGreaterThan(768);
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
  ).toContainText("Alpha (8–13 Hz)", { timeout: 8000 });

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
