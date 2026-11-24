// TODO N18 (live): Repeat with the user's actual labeled MS-03 recording.
import { expect, test } from "@playwright/test";
import { run } from "../frontend/src/api-decode";
import { capture } from "../frontend/src/capture-decode";

const primary = "invisible_light_manipulation";
const context = "incantation_observation";

test("saves and reopens a labeled range with four waveforms and 10/20 Hz synthetic peaks", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Vendor SDK comparison target")
    .selectOption("macos-8.0.9");
  await page.getByRole("button", { name: "Scan", exact: true }).click();
  await expect(
    page.getByRole("option", { name: "Fixture Muse observation review" }),
  ).toBeAttached();
  await page
    .getByRole("combobox", { name: "Headband", exact: true })
    .selectOption("fixture-observations");
  const started = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/sessions") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  const session = run(await (await started).json());
  try {
    await expect(page.getByTestId("connection-state")).toHaveText("Connected");
    const live = page.getByRole("region", { name: "EEG display" });
    await live
      .getByRole("combobox", { name: "Display half-range" })
      .selectOption("10");
    await expect(
      live.getByRole("combobox", { name: "Display half-range" }),
    ).toHaveValue("10");
    await expect(
      live.getByText(/Saved readings and analysis are unchanged/),
    ).toBeVisible();
    const panel = page.getByRole("region", { name: "Recording and markers" });
    await expect(panel.getByLabel("Marker label", { exact: true })).toHaveValue(
      "Interesting",
    );
    await panel
      .getByRole("combobox", { name: "Activity preset", exact: true })
      .selectOption(primary);
    await expect(panel.getByLabel("Marker label", { exact: true })).toHaveValue(
      primary,
    );
    await panel
      .getByLabel("Additional observation labels", { exact: true })
      .fill(context);
    const created = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/captures") &&
        response.request().method() === "POST",
    );
    await panel
      .getByRole("button", { name: "Start range", exact: true })
      .click();
    const recording = capture(await (await created).json());
    await expect
      .poll(
        async () =>
          capture(
            await (await request.get(`/api/captures/${recording.id}`)).json(),
          ).sample_count,
        { timeout: 15_000 },
      )
      .toBeGreaterThan(1200);
    await panel.getByRole("button", { name: "End range", exact: true }).click();
    const review = panel.getByRole("region", { name: "Observation review" });
    const interval = review.getByLabel("Review interval");
    const completed = interval.getByRole("option", {
      name: new RegExp(primary),
    });
    await expect(completed).toBeAttached();
    await interval.selectOption((await completed.getAttribute("value")) ?? "");
    await review.getByRole("button", { name: "Generate review" }).click();
    await expect(
      review.getByRole("img", { name: /raw waveform$/ }),
    ).toHaveCount(4);
    await expect(
      review
        .getByRole("region", { name: "TP9" })
        .getByText("10 Hz", { exact: true }),
    ).toBeVisible();
    await expect(
      review
        .getByRole("region", { name: "AF7" })
        .getByText("20 Hz", { exact: true }),
    ).toBeVisible();
    await expect(
      review.getByRole("list", { name: "Saved marker snapshot" }),
    ).toContainText(context);
    const saved = review.getByLabel("Saved review");
    await expect(saved).not.toHaveValue("");
    const generatedReport = await saved.inputValue();

    await page.getByRole("button", { name: "Disconnect", exact: true }).click();
    await expect(page.getByTestId("connection-state")).toHaveText(
      "Disconnected",
    );
    await page.reload();
    await panel.getByLabel("Saved recording").selectOption(recording.id);
    await saved.selectOption(generatedReport);
    await expect(
      review.getByRole("img", { name: "TP9 alpha over time" }),
    ).toBeVisible();
    await expect(
      review.getByRole("img", { name: "AF7 power spectral density" }),
    ).toBeVisible();
    await expect(
      review.getByRole("list", { name: "Saved marker snapshot" }),
    ).toContainText(primary);
    await expect(
      review.getByRole("list", { name: "Saved marker snapshot" }),
    ).toContainText(context);
  } finally {
    await request.post(`/api/sessions/${session.id}/stop`);
  }
});
