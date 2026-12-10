import { expect, test } from "@playwright/test";

test("첫 화면이 열리고 별명 입력이 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("설계 감각 트레이너");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("설계 감각 트레이너");
  await expect(page.getByLabel("별명")).toBeVisible();
});
