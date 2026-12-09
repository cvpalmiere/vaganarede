import { test, expect } from "@playwright/test";
import { login, CONTAS } from "./helpers";

test.describe("Navegacao e acoes do Admin", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CONTAS.admin.email, CONTAS.admin.senha);
  });

  test("dashboard carrega metricas sem 401", async ({ page }) => {
    const [resposta] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/metricas") && !r.url().includes("serie")),
      page.goto("/admin"),
    ]);
    expect(resposta.status()).toBe(200);
    await expect(page.getByText(/aguardando aprovacao/i)).toBeVisible();
  });

  test("lista de empresas e usuarios carrega sem 401", async ({ page }) => {
    await page.goto("/admin/empresas");
    await expect(page.getByRole("heading", { name: "Empresas Registadas" })).toBeVisible();

    await page.goto("/admin/usuarios");
    await expect(page.getByRole("heading", { name: /usuários/i })).toBeVisible();
  });
});
