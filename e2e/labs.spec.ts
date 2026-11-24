import { expect, test } from "@playwright/test";
import * as decode from "../frontend/src/api-decode";
import { observeSession } from "./session-observers";

test("discovers and reconnects to the test headband through the event stream", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "MuseBoard" })).toBeVisible();
  const sdk = page.getByLabel("Vendor SDK comparison target");
  await expect(sdk.getByRole("option")).toHaveCount(5);
  await expect(
    page
      .getByLabel("Device controls")
      .getByText("Fixture host does not support this release."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Scan" })).toBeDisabled();

  await sdk.selectOption("macos-8.0.9");
  const passedSessions = page
    .getByRole("region", { name: "Recent runs" })
    .getByText("Session · scripted · vendor target 8.0.9 · Passed");
  const previousPassCount = await passedSessions.count();
  const scan = page.getByRole("button", { name: "Scan" });
  const connect = page.getByRole("button", { name: "Connect", exact: true });
  const disconnect = page.getByRole("button", { name: "Disconnect" });
  await scan.click();
  await expect(
    page.getByRole("combobox", { name: "Headband", exact: true }),
  ).toHaveValue("fixture-muse");
  await connect.click();
  await expect(page.getByTestId("connection-state")).toHaveText("Connected");
  await expect(page.getByTestId("eeg-sample-count")).toHaveText("1");
  await expect(page.getByText("TP9: 23.50")).toBeVisible();
  await expect(page.getByText("SDK timestamp: 7 µs · 8.0.9")).toBeVisible();

  await disconnect.click();
  await expect(page.getByTestId("connection-state")).toHaveText("Disconnected");
  await expect(scan).toBeEnabled();
  await scan.click();
  await connect.click();
  await expect(page.getByTestId("connection-state")).toHaveText("Connected");
  await expect(page.getByTestId("eeg-sample-count")).toHaveText("1");
  await disconnect.click();
  await expect(connect).toBeEnabled();
  await expect(
    page
      .getByRole("region", { name: "Recent runs" })
      .getByText("Session · scripted · vendor target 8.0.9 · Passed"),
  ).toHaveCount(previousPassCount + 2);
});

test("explains a failed capture, then retains its history after recovery and reload", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Vendor SDK comparison target")
    .selectOption("macos-8.0.9");
  await page.getByRole("button", { name: "Scan", exact: true }).click();
  await page
    .getByRole("option", { name: "Fixture Muse dropout scenario" })
    .waitFor({ state: "attached" });
  await page
    .getByRole("combobox", { name: "Headband", exact: true })
    .selectOption("fixture-drop");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  const history = page.getByRole("region", { name: "Recent runs" });
  const reason = history.getByText(
    "Bluetooth connection lost. The cause is not confirmed.",
  );
  await expect(reason).toBeVisible();
  await expect(page.getByLabel("Run results explained")).toContainText(
    "not radio packets",
  );
  await expect(history.getByText(/Duration: .* s/).last()).toBeVisible();
  await page
    .getByRole("combobox", { name: "Headband", exact: true })
    .selectOption("fixture-muse");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await expect(page.getByTestId("eeg-sample-count")).toHaveText("1");
  await page.getByRole("button", { name: "Disconnect", exact: true }).click();
  await expect(page.getByTestId("connection-state")).toHaveText("Disconnected");
  await page.reload();
  await expect(reason).toBeVisible();
  await expect(
    history
      .getByText("Session · scripted · vendor target 8.0.9 · Passed")
      .last(),
  ).toBeVisible();
});

test("one live socket viewer leaving does not stop another viewer's capture", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const response = await request.post("/api/sessions", {
    data: { case_id: "macos-8.0.9", device_id: "fixture-muse" },
  });
  expect(response.status()).toBe(201);
  const run = decode.run(await response.json());
  const url = new URL(`/api/sessions/${run.id}/events`, page.url());
  url.protocol = "ws:";
  const first = new WebSocket(url);
  const second = new WebSocket(url);
  const firstView = observeSession(first);
  const secondView = observeSession(second);
  try {
    await Promise.all([firstView.receivedEeg, secondView.receivedEeg]);
    first.close();
    await firstView.closed;
    const active = await request.get(`/api/runs/${run.id}`);
    expect(decode.run(await active.json()).status).toBe("running");
    const result = await request.post(`/api/sessions/${run.id}/stop`);
    expect(decode.run(await result.json()).status).toBe("passed");
    await secondView.closed;
  } finally {
    first.close();
    second.close();
    await request.post(`/api/sessions/${run.id}/stop`);
  }
});

test("reports one runtime row and retains developer build history without build controls", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Vendor SDK comparison target")
    .selectOption("macos-8.0.9");
  await expect(
    page.getByRole("table", { name: "Configured runtime" }).getByRole("row"),
  ).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Build selected" }),
  ).toHaveCount(0);
  const build = await request.post("/api/labs/macos-8.0.9/build");
  expect(decode.run(await build.json()).status).toBe("failed");
  await page.reload();
  const history = page.getByRole("region", { name: "Recent runs" });
  const example = history.getByText("Build · SDK 8.0.9 · Failed");
  await expect(example).toBeVisible();
  await expect(history.getByText(/sample-build\.log$/)).toBeVisible();
  await page.reload();
  await expect(example).toBeVisible();
});
