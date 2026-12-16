import { expect, test } from "@playwright/test";

test("runs the real synthetic generator through API and dashboard without a headband", async ({
  page,
}) => {
  await page.goto("/");
  const demo = page.getByRole("region", {
    name: "Synthetic spike teaching demo",
  });
  await demo.getByRole("button", { name: "Generate synthetic demo" }).click();
  await expect(demo.getByRole("status")).toContainText(
    "3 injected pulses · 3 detected candidates",
  );
  await expect(
    demo.getByRole("img", { name: "Synthetic signal and detected peaks" }),
  ).toBeVisible();
  await expect(demo.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByTestId("connection-state")).not.toHaveText(
    "Connected",
  );
  await page.screenshot({ path: ".artifacts/spike-demo.png", fullPage: true });
});
