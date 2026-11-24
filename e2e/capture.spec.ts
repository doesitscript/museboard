// eslint-disable-next-line sonarjs/todo-tag -- User explicitly deferred N18 hardware validation.
// TODO N18 (live): validate dashboard recording, marker corrections and exports
// with the powered MS-03; this automated scenario intentionally uses synthetic data.
import { expect, test } from "@playwright/test";
import * as decode from "../frontend/src/api-decode";
import * as captureDecode from "../frontend/src/capture-decode";

test("captures a range, tags and corrects a point, and reopens exact exports", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const bandStatus = page.getByRole("status", {
    name: "Headband status",
    exact: true,
  });
  const recordingStatus = page.getByRole("status", {
    name: "Recording status",
    exact: true,
  });
  await expect(bandStatus).toContainText("Disconnected");
  await expect(recordingStatus).toContainText("Not recording");
  await page
    .getByLabel("Vendor SDK comparison target")
    .selectOption("macos-8.0.9");
  await page.getByRole("button", { name: "Scan", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Headband", exact: true })
    .selectOption("fixture-capture");
  const started = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/sessions") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  const run = decode.run(await (await started).json());
  try {
    await expect(page.getByTestId("connection-state")).toHaveText("Connected");
    await expect(bandStatus).toContainText("Receiving EEG");
    await expect(recordingStatus).toContainText("Not recording");
    const panel = page.getByRole("region", { name: "Recording and markers" });
    await panel.getByLabel("Marker label", { exact: true }).fill("eyes open");
    const created = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/captures") &&
        response.request().method() === "POST",
    );
    await panel
      .getByRole("button", { name: "Start range", exact: true })
      .click();
    const recording = captureDecode.capture(await (await created).json());
    expect(recording.mode).toBe("range");
    await expect
      .poll(
        async () =>
          captureDecode.capture(
            await (await request.get(`/api/captures/${recording.id}`)).json(),
          ).sample_count,
      )
      .toBeGreaterThan(2);
    await expect(recordingStatus).toContainText("Recording ·");
    // Wait for the opening marker acknowledgement before deliberately reloading.
    // A reload during an unresolved save is a separate interruption scenario.
    await expect(
      panel.getByRole("button", { name: "End range", exact: true }),
    ).toBeEnabled();
    await page.reload();
    await expect(page.getByTestId("connection-state")).toHaveText("Connected");
    await panel.getByRole("button", { name: "End range", exact: true }).click();
    await expect(
      panel.getByRole("link", { name: "Download range CSV" }),
    ).toBeVisible();
    await expect(page.getByTestId("connection-state")).toHaveText("Connected");
    await expect(recordingStatus).toContainText("Not recording");
    await panel.getByLabel("Marker label", { exact: true }).fill("blink");
    await panel.getByLabel("Marker time in seconds (optional)").fill("0.005");
    await panel
      .getByRole("button", { name: "Mark point", exact: true })
      .click();
    const point = panel
      .getByRole("rowheader", { name: "point", exact: true })
      .locator("..");
    await point.getByRole("spinbutton").fill("0.010");
    await point.getByRole("button", { name: "Save marker" }).click();
    await expect(point).toContainText("original 0.005 s · 1 edits");
    const href = await panel
      .getByRole("link", { name: "Download range CSV" })
      .getAttribute("href");
    await expect(
      panel.getByRole("link", { name: "Download range CSV" }),
    ).toHaveAttribute("href", /ranges\/.+\.csv$/);
    const result = await request.get(href ?? "");
    expect(result.status()).toBe(200);
    const rows = (await result.text()).trim().split("\n");
    expect(rows[0]).toContain("elapsed_seconds");
    expect(rows.length).toBeGreaterThan(4);
    const markers = decode.array(
      await (await request.get(`/api/captures/${recording.id}/markers`)).json(),
      captureDecode.marker,
    );
    const end = markers.find((marker) => marker.kind === "range_end");
    expect(end).toBeDefined();
    for (const row of rows.slice(1)) {
      expect(Number(row.split(",")[1])).toBeLessThanOrEqual(
        end?.at_seconds ?? -1,
      );
    }
    await page.getByRole("button", { name: "Disconnect", exact: true }).click();
    await page.reload();
    await expect(
      panel.getByRole("link", { name: "Download EEG CSV" }),
    ).toBeVisible();
    await expect(
      panel.getByRole("table", { name: "Recording markers" }),
    ).toContainText("original 0.005 s · 1 edits");
  } finally {
    await request.post(`/api/sessions/${run.id}/stop`);
  }
});
