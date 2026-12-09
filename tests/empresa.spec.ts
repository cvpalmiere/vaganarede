import { test, expect } from "@playwright/test";
import { login, CONTAS } from "./helpers";

test.describe("Navegacao e acoes da Empresa", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CONTAS.empresa.email, CONTAS.empresa.senha);
  });

  test("entra direto em vagas (ja aprovada)", async ({ page }) => {
    await expect(page).toHaveURL(/\/empresa\/vagas/);
  });

  test("publica uma vaga", async ({ page }) => {
    const errosConsole: string[] = [];
    page.on("console", (msg) => { if (msg.type() === "error") errosConsole.push(msg.text()); });
    page.on("pageerror", (erro) => errosConsole.push("pageerror: " + erro.message));

    await page.getByRole("link", { name: /nova vaga/i }).click();
    await page.locator("input").first().fill("Vaga Teste Playwright");
    await page.locator("textarea").fill("Descricao de teste automatizado com mais de vinte caracteres.");
    await page.locator("input").last().fill("Brasilia");

    await page.getByRole("button", { name: /publicar vaga/i }).click();

    try {
      const respostaCriacao = await page.waitForResponse(
        (r) => r.url().includes("/api/empresa/vagas") && r.request().method() === "POST",
        { timeout: 15000 }
      );

      if (!respostaCriacao.ok()) {
        const corpo = await respostaCriacao.text();
        throw new Error(`Falha ao criar vaga - status ${respostaCriacao.status()}: ${corpo}`);
      }
    } catch (erroEspera) {
      throw new Error(
        `Nenhuma requisicao POST para /api/empresa/vagas foi detectada.\nErros de console capturados: ${JSON.stringify(errosConsole, null, 2)}\nErro original: ${erroEspera}`
      );
    }

    await expect(page).toHaveURL(/\/empresa\/vagas$/);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("Vaga Teste Playwright").first()).toBeVisible({ timeout: 10000 });
  });

  test("acessa o banco de curriculos sem 401", async ({ page }) => {
    await page.goto("/empresa/candidatos");
    await expect(page.getByRole("heading", { name: /banco de curr.culos/i })).toBeVisible();
  });
});


