import { expect, test, type APIRequestContext } from "@playwright/test";

// eslint-disable-next-line sonarjs/todo-tag -- TODO N18 remains a separate physical validation gate (DOE-103).
// TODO N18 (live): synthetic replay and scripted sessions do not certify Muse hardware.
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
          const resp = await request.get(`/api/runs/${runId}`);
          if (resp.status() !== 200) return 0;
          return ((await resp.json()) as { packet_count: number }).packet_count;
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
          const resp = await request.get(`/api/captures/${captureId ?? ""}`);
          if (resp.status() !== 200) return 0;
          return ((await resp.json()) as { sample_count: number }).sample_count;
        },
        { timeout: 10000 },
      )
      .toBeGreaterThan(600);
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

test("W07/W08 Route A Butterchurn sandbox: audited presets, mapping switch, multi-pane isolation, freeze, lineage ⓘ, and save/reload", async ({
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

  await page.goto("/");
  await page.getByTestId("tab-visualization").click();
  await expect(page.getByTestId("visualization-workspace")).toBeVisible();

  // Add two independent Butterchurn panes
  await page.getByTestId("add-pane-select").selectOption("butterchurn");
  await page.getByTestId("add-pane-btn").click();
  await page.getByTestId("add-pane-btn").click();

  const dockTabs = page.locator(".dv-tab");
  await expect(dockTabs).toHaveCount(3);

  // Configure Pane 1 on _Mig_085, switch Mapping A -> Mapping B
  await dockTabs.nth(1).click();
  const pane1 = page.locator("[data-testid^='viz-pane-']:visible").first();
  const pane1Id = ((await pane1.getAttribute("data-testid")) ?? "").replace(
    "viz-pane-",
    "",
  );
  await expect(pane1.getByTestId("plugin-butterchurn")).toBeVisible({
    timeout: 10000,
  });

  const presetSel1 = pane1.getByTestId("butterchurn-preset-select");
  await expect(presetSel1.locator("option")).toHaveCount(6);
  await expect(presetSel1).toHaveValue("_Mig_085");

  await pane1.getByTestId(`pane-source-${pane1Id}`).selectOption(captureSource);
  await expect(
    pane1.getByTestId(`pane-inactive-banner-${pane1Id}`),
  ).toHaveCount(0, { timeout: 10000 });

  const mappingSel1 = pane1.getByTestId("butterchurn-mapping-select");
  await expect(mappingSel1).toHaveValue("mig085_r02_rms_r01_mean_v1");
  await mappingSel1.selectOption("mig085_r05_centroid_r03_band_v1");
  await expect(mappingSel1).toHaveValue("mig085_r05_centroid_r03_band_v1");

  // Verify SettingsDrawer fields + W08 ⓘ MappingInfoPopover equations & replayable event log
  await pane1.getByTestId(`pane-settings-btn-${pane1Id}`).click();
  const drawer1 = pane1.getByTestId(`settings-drawer-${pane1Id}`);
  await expect(drawer1).toContainText("Fixed Scale V_ref");
  await expect(drawer1).toContainText("Deadband Threshold");
  await expect(drawer1).toContainText("Phase Gain");
  await expect(drawer1).toContainText("Palette Mode");
  await expect(drawer1).toContainText("Route A closure injection");

  await pane1.getByTestId(`pane-info-btn-${pane1Id}`).click();
  const info1 = pane1.getByTestId(`pane-info-popover-${pane1Id}`);
  await expect(info1).toBeVisible();
  await expect(info1).toContainText("mig085_r05_centroid_r03_band_v1");
  await pane1.getByTestId(`pane-info-details-${pane1Id}`).click();
  await expect(info1).toContainText("Sandbox Mapping & Equations");
  await expect(info1).toContainText("Recent Replayable Events");
  await expect(info1).toContainText("mapping_change");
  await expect(pane1.getByTestId("butterchurn-export-lineage")).toBeVisible();

  // Configure Pane 2 independently on Zylot - Star Ornament + verify pause freeze
  await dockTabs.nth(2).click();
  const pane2 = page
    .locator(
      `[data-testid^='viz-pane-']:visible:not([data-testid='viz-pane-${pane1Id}'])`,
    )
    .first();
  await expect(pane2).toBeVisible({ timeout: 5000 });
  const pane2Id = ((await pane2.getAttribute("data-testid")) ?? "").replace(
    "viz-pane-",
    "",
  );
  await expect(pane2.getByTestId("plugin-butterchurn")).toBeVisible({
    timeout: 10000,
  });
  await pane2
    .getByTestId("butterchurn-preset-select")
    .selectOption("Goody - The Wild Vort");
  await expect(pane2.getByTestId("butterchurn-mapping-select")).toHaveValue(
    "wild_vort_r02_twist_r05_centroid_v1",
  );
  await pane2
    .getByTestId("butterchurn-preset-select")
    .selectOption("Zylot - Star Ornament");
  await expect(pane2.getByTestId("butterchurn-mapping-select")).toHaveValue(
    "star_ornament_r02_orbit_r01_shift_v1",
  );
  await pane2.getByTestId(`pane-source-${pane2Id}`).selectOption(captureSource);
  await expect(
    pane2.getByTestId(`pane-inactive-banner-${pane2Id}`),
  ).toHaveCount(0, { timeout: 10000 });

  // Verify pause freeze on Pane 2 and resume
  await pane2.getByTestId(`pane-pause-${pane2Id}`).click();
  await expect(
    pane2.getByTestId(`pane-inactive-banner-${pane2Id}`),
  ).toBeVisible();
  await expect(pane2.getByTestId(`pane-state-${pane2Id}`)).toContainText(
    /paused/i,
  );
  await pane2.getByTestId(`pane-pause-${pane2Id}`).click();
  await expect(
    pane2.getByTestId(`pane-inactive-banner-${pane2Id}`),
  ).toHaveCount(0, { timeout: 10000 });

  // Confirm Pane 1 was NOT altered by Pane 2 switch
  await dockTabs.nth(1).click();
  await expect(pane1.getByTestId("butterchurn-preset-select")).toHaveValue(
    "_Mig_085",
  );
  await expect(pane1.getByTestId("butterchurn-mapping-select")).toHaveValue(
    "mig085_r05_centroid_r03_band_v1",
  );

  // Save experiment, switch away, reload saved experiment, and confirm presetName + mappingId restore cleanly
  await page.getByTestId("experiment-name-input").fill("W07 Route A Dual Pane");
  await page.getByTestId("experiment-save-btn").click();
  await expect(
    page.getByTestId("experiment-select").locator("option", {
      hasText: "W07 Route A Dual Pane",
    }),
  ).toHaveCount(1);

  await dockTabs.nth(2).click();
  await pane2.getByTestId("butterchurn-preset-select").selectOption("_Mig_085");
  await page.getByTestId("experiment-load-btn").click();

  await expect(dockTabs).toHaveCount(3);
  await dockTabs.nth(1).click();
  await expect(page.locator("[data-testid^='viz-pane-']:visible")).toHaveCount(
    1,
    { timeout: 5000 },
  );
  await expect(
    page
      .locator("[data-testid^='viz-pane-']:visible")
      .first()
      .getByTestId("butterchurn-mapping-select"),
  ).toHaveValue("mig085_r05_centroid_r03_band_v1", { timeout: 10000 });
  const loadedPane1Id = (
    (await page
      .locator("[data-testid^='viz-pane-']:visible")
      .first()
      .getAttribute("data-testid")) ?? ""
  ).replace("viz-pane-", "");
  await dockTabs.nth(2).click();
  await expect(
    page
      .locator(
        `[data-testid^='viz-pane-']:visible:not([data-testid='viz-pane-${loadedPane1Id}'])`,
      )
      .first()
      .getByTestId("butterchurn-preset-select"),
  ).toHaveValue("Zylot - Star Ornament", { timeout: 10000 });

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

async function expectNonBlankButterchurnSnapshot(
  pane: ReturnType<import("@playwright/test").Page["locator"]>,
): Promise<void> {
  await expect
    .poll(
      async () =>
        pane
          .getByTestId("butterchurn-frozen-snapshot")
          .evaluate((el: HTMLCanvasElement) => {
            const ctx = el.getContext("2d");
            if (!ctx || el.width === 0 || el.height === 0) return 0;
            const data = ctx.getImageData(0, 0, el.width, el.height).data;
            let nonZero = 0;
            for (let i = 0; i < data.length; i += 16) {
              if (data[i] + data[i + 1] + data[i + 2] > 0) nonZero += 1;
            }
            return nonZero;
          }),
      { timeout: 12000 },
    )
    .toBeGreaterThan(0);
}

test("W10 active WebGL2 acceptance across all 4 W09 presets on live-shaped synthetic EEG", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  const session = await request.post("/api/sessions", {
    data: { device_id: "fixture-observations" },
  });
  expect(session.status()).toBe(201);
  const runId = ((await session.json()) as { id: string }).id;

  try {
    await expect
      .poll(
        async () => {
          const resp = await request.get(`/api/runs/${runId}`);
          if (resp.status() !== 200) return 0;
          return ((await resp.json()) as { packet_count: number }).packet_count;
        },
        { timeout: 10000 },
      )
      .toBeGreaterThan(0);

    await page.goto("/");
    await page.getByTestId("tab-visualization").click();
    await expect(page.getByTestId("visualization-workspace")).toBeVisible();

    await page.getByTestId("add-pane-select").selectOption("butterchurn");
    await page.getByTestId("add-pane-btn").click();
    await page.locator(".dv-tab").nth(1).click();

    const pane = page.locator("[data-testid^='viz-pane-']:visible").first();
    const paneId = ((await pane.getAttribute("data-testid")) ?? "").replace(
      "viz-pane-",
      "",
    );
    await expect(pane.getByTestId("plugin-butterchurn")).toBeVisible({
      timeout: 10000,
    });
    await expect(
      pane.getByTestId(`pane-inactive-banner-${paneId}`),
    ).toHaveCount(0, { timeout: 10000 });

    const w09Presets: readonly (readonly [string, string])[] = [
      ["Goody - The Wild Vort", "wild_vort_r02_twist_r05_centroid_v1"],
      ["_Mig_049", "mig049_r02_rms_r03_alpha_bloom_v1"],
      [
        "Zylot - True Visionary (Final Mix)",
        "true_visionary_r02_spiral_r05_winding_v1",
      ],
      [
        "Flexi - smashing fractals [acid etching mix]",
        "smashing_fractals_r02_rings_r01_tint_v1",
      ],
    ];

    const presetSel = pane.getByTestId("butterchurn-preset-select");
    const mappingSel = pane.getByTestId("butterchurn-mapping-select");
    const infoBtn = pane.getByTestId(`pane-info-btn-${paneId}`);
    const infoPopover = pane.getByTestId(`pane-info-popover-${paneId}`);

    await infoBtn.click();
    await expect(infoPopover).toBeVisible();
    await pane.getByTestId(`pane-info-details-${paneId}`).click();

    for (const [presetName, mappingId] of w09Presets) {
      await presetSel.selectOption(presetName);
      await expect(mappingSel).toHaveValue(mappingId);
      await expectNonBlankButterchurnSnapshot(pane);

      await expect(infoPopover).toContainText(presetName);
      await expect(infoPopover).toContainText(mappingId);
      await expect(infoPopover).toContainText("compliant_closure_adapted");
      await expect(infoPopover).toContainText("Sandbox Mapping & Equations");
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  } finally {
    await request.post(`/api/sessions/${runId}/stop`).catch(() => undefined);
  }
});
