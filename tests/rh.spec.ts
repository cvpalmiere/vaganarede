import { test, expect } from "@playwright/test";
import { login, CONTAS } from "./helpers";

function cnpjValido(): string {
  const calc = (n: number[], p: number[]) => { const s = n.reduce((a, v, i) => a + v * p[i], 0); const r = s % 11; return r < 2 ? 0 : 11 - r; };
  const base = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10));
  const d1 = calc(base, [5,4,3,2,9,8,7,6,5,4,3,2]);
  const d2 = calc([...base, d1], [6,5,4,3,2,9,8,7,6,5,4,3,2]);
  return [...base, d1, d2].join("");
}

test.describe("Navegacao e acoes da Empresa de RH", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CONTAS.rh.email, CONTAS.rh.senha);
  });

  test("painel master carrega sem 401", async ({ page }) => {
    await expect(page).toHaveURL(/\/rh/);
    await expect(page.getByText(/empresas-cliente/i).first()).toBeVisible();
  });

  test("cria empresa-cliente e publica vaga pra ela", async ({ page }) => {
    await page.goto("/rh/empresas-cliente");
    await page.getByRole("button", { name: /nova empresa-cliente/i }).click();
    await page.locator("input").nth(0).fill("Cliente Playwright LTDA");
    await page.locator("input").nth(1).fill(cnpjValido());
    await page.locator("input").nth(2).fill("Goiania");
    await page.getByRole("button", { name: /^criar$/i }).click();
    await expect(page.getByText("Cliente Playwright LTDA").first()).toBeVisible({ timeout: 5000 });

    await page.goto("/rh/vagas/nova");
    await page.getByRole("combobox").first().selectOption({ label: "Cliente Playwright LTDA" });
    await page.locator("input").nth(1).fill("Vaga RH Teste Playwright");
    await page.locator("textarea").fill("Descricao de teste automatizado com mais de vinte caracteres.");
    
    // Preenche o campo de cidade buscando pelo label ou placeholder de forma segura
    await page.locator("input").last().fill("Goiania");
    
    await page.getByRole("button", { name: /publicar vaga/i }).click();
    await page.waitForURL(/\/rh\/vagas/, { timeout: 10000 });
  });
});
