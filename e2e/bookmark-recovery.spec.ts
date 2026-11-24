// TODO N18: repeat this synthetic recovery/marker flow with an available MS-03.
import { expect, test } from "@playwright/test";
import { run } from "../frontend/src/api-decode";
import { capture } from "../frontend/src/capture-decode";

test("restores an open recording without duplicate owners and reconnects without silently resuming capture", async ({
  page,
  request,
}) => {
  let starts = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/sessions")) starts += 1;
  });
  await page.goto("/");
  await page
    .getByLabel("Vendor SDK comparison target")
    .selectOption("macos-8.0.9");
  await page.getByRole("button", { name: "Scan", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Headband", exact: true })
    .selectOption("fixture-capture");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByTestId("connection-state")).toHaveText("Connected");
  let live = run(await (await request.get("/api/sessions/current")).json());
  try {
    const panel = page.getByRole("region", {
      name: "Recording and markers",
      exact: true,
    });
    await panel
      .getByRole("checkbox", { name: "Add label incantation_observation" })
      .check();
    const saved = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/captures") && r.request().method() === "POST",
    );
    await panel
      .getByRole("button", { name: "Start range", exact: true })
      .click();
    const recording = capture(await (await saved).json());
    await expect(panel.getByText(/Open range:/)).toContainText(
      "incantation_observation",
    );
    const observations = page.getByRole("status", {
      name: "Saved observation status",
      exact: true,
    });
    await expect(observations).toContainText(
      "Active saved range: Interesting · incantation_observation",
    );
    await expect(
      panel.getByRole("status", { name: "Bookmark save status" }),
    ).toContainText("Saved range start");
    await page
      .getByRole("button", { name: "Restore / Reconnect", exact: true })
      .click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Restored the existing session view" }),
    ).toBeVisible();
    await expect(panel.getByLabel("Saved recording")).toHaveValue(recording.id);
    expect(starts).toBe(1);
    await panel
      .getByRole("button", { name: "Mark point", exact: true })
      .click();
    await expect(
      panel.getByRole("status", { name: "Bookmark save status" }),
    ).toContainText("Saved point");
    await expect(observations).toContainText("Saved point markers: 1");
    await expect(
      panel.getByLabel("Marker time in seconds (optional)"),
    ).toHaveValue("");
    await page.getByRole("button", { name: "Disconnect", exact: true }).click();
    await expect(page.getByTestId("connection-state")).toHaveText(
      "Disconnected",
    );
    await page
      .getByRole("button", { name: "Restore / Reconnect", exact: true })
      .click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Recording has not been restarted" }),
    ).toBeVisible();
    await expect(page.getByTestId("connection-state")).toHaveText("Connected");
    live = run(await (await request.get("/api/sessions/current")).json());
    expect(starts).toBe(2);
    await expect(
      page.getByRole("status", { name: "Recording status", exact: true }),
    ).toContainText("Not recording");
    const previous = capture(
      await (await request.get(`/api/captures/${recording.id}`)).json(),
    );
    expect(previous.status).toBe("stopped");
    const manifestResponse = await request.get(
      `/api/captures/${recording.id}/manifest`,
    );
    expect(await manifestResponse.text()).toContain('"open_range":"');
  } finally {
    await request.post(`/api/sessions/${live.id}/stop`);
  }
});
