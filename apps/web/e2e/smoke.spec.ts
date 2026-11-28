import { expect, test } from "@playwright/test";

test("completes a 15 second guest test and shows its result", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "15" })).toHaveClass(/selected/);
  const input = page.getByLabel("Type the displayed text here");
  await input.fill("practice");
  await expect(page.locator(".live-stats")).toContainText("15");
  await page.waitForTimeout(16000);
  await expect(page.getByText("wpm", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next test" })).toBeVisible();
});
