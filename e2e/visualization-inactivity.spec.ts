import { expect, test, type APIRequestContext } from "@playwright/test";

// eslint-disable-next-line sonarjs/todo-tag -- TODO N18 remains a separate physical validation gate (DOE-103).
// TODO N18 (live): synthetic replay and scripted transport do not certify hardware.
async function seedFiniteSyntheticCapture(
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

test("DOE-96 inactive UI before input, on Pause/EOF, F06 refresh freeze, and F07 fixed_range_mean cached baseline", async ({
  page,
  request,
}) => {
  test.setTimeout(60000);
  const captureId = await seedFiniteSyntheticCapture(request);

  const captureSource = `capture:${captureId}`;
  await page.goto("/");
  await page.getByTestId("tab-visualization").click();
  await expect(page.getByTestId("visualization-workspace")).toBeVisible();

  // Mount Butterchurn on unbound "live" source (0 active live runs)
  await page.getByTestId("add-pane-select").selectOption("butterchurn");
  await page.getByTestId("add-pane-btn").click();
  const pane = page
    .locator("[data-testid^='viz-pane-']")
    .filter({ has: page.getByTestId("plugin-butterchurn") })
    .first();
  await expect(pane).toBeVisible();
  const paneId = ((await pane.getAttribute("data-testid")) ?? "").replace(
    "viz-pane-",
    "",
  );
  await pane.getByTestId(`pane-source-${paneId}`).selectOption("live");

  await expect(
    pane.getByTestId(`pane-inactive-banner-${paneId}`),
  ).toBeVisible();
  await expect(pane.getByTestId(`pane-stage-${paneId}`)).toHaveClass(
    /viz-pane-stage--inactive/,
  );
  await expect(
    pane.getByTestId(`pane-below-stage-note-${paneId}`),
  ).toContainText(/no eeg/i);

  // Switch to finite synthetic capture replay and observe active state + Pause inactivity
  await pane.getByTestId(`pane-source-${paneId}`).selectOption(captureSource);
  await expect(pane.getByTestId(`pane-inactive-banner-${paneId}`)).toHaveCount(
    0,
    { timeout: 10000 },
  );
  await expect(
    pane.getByTestId(`pane-below-stage-note-${paneId}`),
  ).toContainText(/eeg/i);

  await pane.getByTestId(`pane-pause-${paneId}`).click();
  await expect(
    pane.getByTestId(`pane-inactive-banner-${paneId}`),
  ).toBeVisible();
  await expect(pane.getByTestId(`pane-state-${paneId}`)).toContainText(
    /paused/i,
  );

  // Resume, uncheck Loop at 4x speed, verify natural EOF -> ended, and confirm F06 refresh-sources keeps freeze
  await pane.getByTestId(`pane-pause-${paneId}`).click();
  await pane.getByTestId(`pane-speed-${paneId}`).selectOption("4");
  const loopBox = pane.locator(".viz-inline-check input[type='checkbox']");
  await loopBox.setChecked(false);
  await expect(pane.getByTestId(`pane-state-${paneId}`)).toContainText(
    /ended/i,
    { timeout: 10000 },
  );
  await expect(
    pane.getByTestId(`pane-inactive-banner-${paneId}`),
  ).toBeVisible();

  await page.getByTestId("refresh-sources-btn").click();
  await expect(pane.getByTestId(`pane-state-${paneId}`)).toContainText(
    /ended/i,
  );
  await expect(
    pane.getByTestId(`pane-inactive-banner-${paneId}`),
  ).toBeVisible();
  await expect(
    pane.getByTestId(`pane-below-stage-note-${paneId}`),
  ).toContainText(/no eeg|frozen/i);

  // F07: Dual Delta under fixed_range_mean stays active with A:cached (static) when slotA ends and live slotB continues
  const liveSess = await request.post("/api/sessions", {
    data: { device_id: "fixture-observations" },
  });
  expect(liveSess.status()).toBe(201);
  const liveRunId = ((await liveSess.json()) as { id: string }).id;
  try {
    await expect
      .poll(
        async () => {
          const resp = await request.get(`/api/runs/${liveRunId}`);
          if (resp.status() !== 200) return 0;
          return ((await resp.json()) as { packet_count: number }).packet_count;
        },
        { timeout: 10000 },
      )
      .toBeGreaterThan(0);

    await page.getByTestId("refresh-sources-btn").click();
    await page
      .getByTestId("add-pane-select")
      .selectOption("scientific-dual-delta");
    await page.getByTestId("add-pane-btn").click();
    const deltaPane = page
      .locator("[data-testid^='viz-pane-']")
      .filter({ has: page.getByTestId("plugin-scientific-dual-delta") })
      .first();
    await expect(deltaPane).toBeVisible();
    const deltaId = (
      (await deltaPane.getAttribute("data-testid")) ?? ""
    ).replace("viz-pane-", "");

    await deltaPane.getByTestId(`pane-settings-btn-${deltaId}`).click();
    await deltaPane
      .locator(`#viz-cfg-${deltaId}-baselinePolicy`)
      .selectOption("fixed_range_mean");

    await deltaPane
      .locator(`[data-testid='pane-source-${deltaId}']`)
      .selectOption(captureSource);
    await deltaPane
      .locator(`[data-testid='pane-channel-${deltaId}']`)
      .selectOption("AF7");
    const deltaLoop = deltaPane.locator(
      ".viz-inline-check input[type='checkbox']",
    );
    await deltaLoop.setChecked(false);
    await deltaPane.getByTestId(`pane-speed-${deltaId}`).selectOption("4");
    await deltaPane
      .locator(`[data-testid='pane-slot-source-${deltaId}-slotB']`)
      .selectOption("live");
    await deltaPane
      .locator(`[data-testid='pane-slot-channel-${deltaId}-slotB']`)
      .selectOption("AF8");

    await expect(
      deltaPane.getByTestId("dual-delta-spectral-summary"),
    ).toContainText("PSD_B − PSD_A", { timeout: 15000 });
    await expect(
      deltaPane.getByTestId("dual-delta-relational-summary"),
    ).toContainText("A:cached (static)", { timeout: 15000 });
    await expect(
      deltaPane.getByTestId("dual-delta-relational-summary"),
    ).toContainText("B:ready");
    await expect(
      deltaPane.getByTestId(`pane-inactive-banner-${deltaId}`),
    ).toHaveCount(0);
    await deltaPane.getByTestId(`pane-close-btn-${deltaId}`).click();
    await pane.getByTestId(`pane-close-btn-${paneId}`).click();
  } finally {
    await request
      .post(`/api/sessions/${liveRunId}/stop`)
      .catch(() => undefined);
    await expect
      .poll(
        async () => {
          const resp = await request.get("/api/visualization/sources");
          if (resp.status() !== 200) return true;
          const body = (await resp.json()) as {
            active_outputs: { transform_id?: string | null }[];
          };
          return body.active_outputs.some(
            (o) => o.transform_id === "dual_delta",
          );
        },
        { timeout: 10000 },
      )
      .toBe(false);
  }
});
