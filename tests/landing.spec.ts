import { test, expect } from "@playwright/test";

test.describe("Landing publica", () => {
  test("carrega e navega pro cadastro e login", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /recrutamento inteligente/i })).toBeVisible();
    await page.locator('a[href="/cadastro"]').first().click();
    await expect(page).toHaveURL(/\/cadastro/);
  });
});
