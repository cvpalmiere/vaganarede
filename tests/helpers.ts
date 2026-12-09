import { Page } from "@playwright/test";

export async function aceitarCookies(page: Page) {
  const botaoCookies = page.getByRole("button", { name: /entendi e aceitar/i });
  if (await botaoCookies.isVisible({ timeout: 2000 }).catch(() => false)) {
    await botaoCookies.click();
  }
}

export async function login(page: Page, email: string, senha: string) {
  await page.goto("/login");
  await aceitarCookies(page);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(senha);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForLoadState("networkidle");
}

export const CONTAS = {
  admin: { email: process.env.SEED_ADMIN_EMAIL!, senha: process.env.SEED_ADMIN_SENHA! },
  candidato: { email: process.env.SEED_CANDIDATO_EMAIL!, senha: process.env.SEED_CANDIDATO_SENHA! },
  empresa: { email: process.env.SEED_EMPRESA_EMAIL!, senha: process.env.SEED_EMPRESA_SENHA! },
  rh: { email: process.env.SEED_EMPRESA_RH_EMAIL!, senha: process.env.SEED_EMPRESA_RH_SENHA! },
};
