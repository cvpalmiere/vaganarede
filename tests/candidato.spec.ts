import { test, expect } from "@playwright/test";
import { login, CONTAS } from "./helpers";

test.describe("Navegacao e acoes do Candidato", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CONTAS.candidato.email, CONTAS.candidato.senha);
  });

  test("painel carrega com completude de perfil", async ({ page }) => {
    await expect(page).toHaveURL(/\/candidato/);
    await expect(page.getByText(/completude do perfil/i)).toBeVisible();
  });

  test("navega entre todas as abas internas sem 401", async ({ page }) => {
    for (const rota of ["/candidato/perfil", "/candidato/skills", "/candidato/vagas", "/candidato/documentos", "/candidato/recomendadas"]) {
      const [resposta] = await Promise.all([page.waitForResponse((r) => r.url().includes(rota) || r.status() < 400, { timeout: 5000 }).catch(() => null), page.goto(rota)]);
      await expect(page.locator("body")).not.toContainText("401");
    }
  });

  test("atualiza o perfil", async ({ page }) => {
    await page.goto("/candidato/perfil");
    await page.locator('input[type="tel"]').fill("61988887777");
    await page.getByRole("button", { name: /salvar perfil/i }).click();
    await page.waitForLoadState("networkidle");
  });

  test("adiciona uma skill", async ({ page }) => {
    await page.goto("/candidato/skills");
    await page.getByPlaceholder(/ex: react/i).fill("Playwright");
    await page.getByRole("button", { name: /^adicionar$/i }).click();
    await expect(page.getByText(/playwright/i)).toBeVisible({ timeout: 5000 });
  });
});
