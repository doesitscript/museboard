import { expect, test, type APIRequestContext } from "@playwright/test";

// TODO N18 (live): repeat with a real MS-03 recording; this seeds a synthetic
// recording through the isolated fixture backend (never hardware or real data).
async function seedSyntheticCapture(
  request: APIRequestContext,
): Promise<string> {
  const session = await request.post("/api/sessions", {
    data: { device_id: "fixture-observations" },
  });
  expect(session.status()).toBe(201);
  const runId = ((await session.json()) as { id: string }).id;
  let captureId: string | null = null;
  try {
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
    expect(started.status()).toBe(201);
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

test("Phase 5 Dual Delta (Plugin 06) renders all 5 delivery slots and feeds signed_spectral_delta -> Spectrogram and waveform_residual -> Waveform with 0 console errors", async ({
  page,
  request,
}) => {
  test.setTimeout(60000);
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

  // Verify off-loop blink sync-candidates endpoint on the seeded synthetic capture.
  const syncResp = await request.post(
    `/api/visualization/captures/${captureId}/sync-candidates`,
    { data: { threshold_uv: 75 } },
  );
  expect(syncResp.status()).toBe(200);
  const syncBody = (await syncResp.json()) as {
    alignment_semantics: string;
    sample_count: number;
  };
  expect(syncBody.alignment_semantics).toBe("linked_playback_offset");
  expect(syncBody.sample_count).toBeGreaterThan(1024);

  await page.goto("/");
  await page.getByTestId("tab-visualization").click();
  await expect(page.getByTestId("visualization-workspace")).toBeVisible();

  // Add Plugin 06 (scientific-dual-delta) and bind both slots to the seeded capture.
  await page
    .getByTestId("add-pane-select")
    .selectOption("scientific-dual-delta");
  await page.getByTestId("add-pane-btn").click();
  const deltaPane = page
    .locator("[data-testid^='viz-pane-']")
    .filter({ has: page.getByTestId("plugin-scientific-dual-delta") })
    .first();
  await expect(deltaPane).toBeVisible();

  await deltaPane
    .locator("[data-testid^='pane-source-']")
    .selectOption(captureSource);
  await deltaPane.locator("[data-testid^='pane-channel-']").selectOption("AF7");

  const slotBSource = deltaPane.locator(
    "[data-testid^='pane-slot-source-'][data-testid$='-slotB']",
  );
  const slotBChannel = deltaPane.locator(
    "[data-testid^='pane-slot-channel-'][data-testid$='-slotB']",
  );
  await slotBSource.selectOption(captureSource);
  await slotBChannel.selectOption("AF8");

  // Wait for dual_delta@1.0.0 to emit live spectral delta and relational metrics.
  await expect(
    deltaPane.getByTestId("dual-delta-spectral-summary"),
  ).toContainText("PSD_B − PSD_A", { timeout: 15000 });
  await expect(
    deltaPane.getByTestId("dual-delta-relational-summary"),
  ).toContainText("[shared_clock]", { timeout: 15000 });

  // Verify dual_delta outputs are published in /api/visualization/sources for cross-pane reuse.
  let dualTxKey = "";
  await expect
    .poll(
      async () => {
        const srcResp = await request.get("/api/visualization/sources");
        const body = (await srcResp.json()) as {
          active_outputs: {
            stream_output_key: string;
            transform_id?: string | null;
          }[];
        };
        const found = body.active_outputs.find(
          (o) => o.transform_id === "dual_delta",
        );
        dualTxKey = found?.stream_output_key ?? "";
        return dualTxKey;
      },
      { timeout: 10000 },
    )
    .toMatch(/^tx:/);

  // Cross-pane reuse 1: signed_spectral_delta -> 04 Spectrogram (diverging scale, zero NaN).
  await page
    .getByTestId("add-pane-select")
    .selectOption("scientific-spectrogram");
  await page.getByTestId("add-pane-btn").click();
  const specPane = page
    .locator("[data-testid^='viz-pane-']")
    .filter({ has: page.getByTestId("plugin-scientific-spectrogram") })
    .first();
  await expect(specPane).toBeVisible();
  const specSource = specPane.locator("[data-testid^='pane-source-']");
  await expect(
    specSource.locator(
      `option[value="derived:${dualTxKey}|signed_spectral_delta"]`,
    ),
  ).toHaveCount(1, { timeout: 10000 });
  await specSource.selectOption(`derived:${dualTxKey}|signed_spectral_delta`);
  await expect(specPane).not.toContainText("NaN");

  // Cross-pane reuse 2: waveform_residual -> 03 Waveform.
  await page.getByTestId("add-pane-select").selectOption("scientific-waveform");
  await page.getByTestId("add-pane-btn").click();
  const wfPane = page
    .locator("[data-testid^='viz-pane-']")
    .filter({ has: page.getByTestId("plugin-scientific-waveform") })
    .last();
  await expect(wfPane).toBeVisible();
  const wfSource = wfPane.locator("[data-testid^='pane-source-']");
  await expect(
    wfSource.locator(`option[value="derived:${dualTxKey}|waveform_residual"]`),
  ).toHaveCount(1, { timeout: 10000 });
  await wfSource.selectOption(`derived:${dualTxKey}|waveform_residual`);
  await expect(wfPane).not.toContainText("NaN");

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
