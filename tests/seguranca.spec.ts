import { test, expect } from "@playwright/test";
import { login, CONTAS } from "./helpers";

test.describe("Tentativas de burlar o middleware", () => {
  test("deslogado nao acessa nenhuma area protegida", async ({ page }) => {
    for (const rota of ["/candidato", "/empresa/vagas", "/rh", "/admin"]) {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("candidato tentando /admin e /empresa e bloqueado e mandado pra home", async ({ page }) => {
    await login(page, CONTAS.candidato.email, CONTAS.candidato.senha);
    await page.goto("/admin");
    await expect(page).toHaveURL("http://localhost:3000/");
    await page.goto("/empresa/vagas");
    await expect(page).toHaveURL("http://localhost:3000/");
    await page.goto("/rh");
    await expect(page).toHaveURL("http://localhost:3000/");
  });

  test("empresa tentando /admin e /rh e bloqueada", async ({ page }) => {
    await login(page, CONTAS.empresa.email, CONTAS.empresa.senha);
    await page.goto("/admin");
    await expect(page).toHaveURL("http://localhost:3000/");
    await page.goto("/rh");
    await expect(page).toHaveURL("http://localhost:3000/");
  });

  test("rh tentando /admin e /empresa e bloqueada", async ({ page }) => {
    await login(page, CONTAS.rh.email, CONTAS.rh.senha);
    await page.goto("/admin");
    await expect(page).toHaveURL("http://localhost:3000/");
    await page.goto("/empresa/vagas");
    await expect(page).toHaveURL("http://localhost:3000/");
  });

  test("rota de admin da api responde 401 para quem nao e admin", async ({ page, request }) => {
    await login(page, CONTAS.candidato.email, CONTAS.candidato.senha);
    const cookies = await page.context().cookies();
    const cabecalho = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const resposta = await request.get("http://localhost:3000/api/admin/metricas", {
      headers: { Cookie: cabecalho },
    });
    expect(resposta.status()).toBe(401);
  });
});
