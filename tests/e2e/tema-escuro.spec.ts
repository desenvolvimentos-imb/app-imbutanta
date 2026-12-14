// 028 (US12): modo escuro escolhido pela própria pessoa, guardado no aparelho. Padrão é Claro (mesmo com o aparelho escuro),
// o primeiro quadro já nasce no tema certo (sem piscar), Automático segue o aparelho e a impressão fica sempre clara.
// Só contas fictícias do seed local.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";

const CHAVE = "im-butanta:tema";
const temaDaPagina = (page: Page) => page.evaluate(() => document.documentElement.getAttribute("data-tema"));
const corDoFundo = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("sem escolha guardada o tema é Claro, mesmo com o aparelho escuro", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/entrar");
  expect(await temaDaPagina(page)).toBe("claro");
  expect(await corDoFundo(page)).toBe("rgb(246, 243, 238)");
});

test("escolher Escuro em Conta vale na hora e continua depois de recarregar", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/conta");
  await expect(page.getByRole("heading", { name: "Aparência" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Claro" })).toBeChecked();
  await page.getByRole("radio", { name: "Escuro" }).check();
  await expect.poll(() => temaDaPagina(page)).toBe("escuro");
  expect(await corDoFundo(page)).toBe("rgb(16, 22, 25)");
  expect(await page.evaluate((c) => localStorage.getItem(c), CHAVE)).toBe("escuro");

  await page.reload();
  expect(await temaDaPagina(page)).toBe("escuro");
  await expect(page.getByRole("radio", { name: "Escuro" })).toBeChecked();

  await page.getByRole("radio", { name: "Claro" }).check();
  await expect.poll(() => temaDaPagina(page)).toBe("claro");
});

test("primeiro quadro: com Escuro guardado, data-tema já vale `escuro` antes da hidratação", async ({ page }) => {
  await page.addInitScript((c) => localStorage.setItem(c, "escuro"), CHAVE);
  let temaNoDomContentLoaded: string | null = null;
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { __temaInicial: string | null }).__temaInicial = document.documentElement.getAttribute("data-tema");
    });
  });
  await page.goto("/entrar", { waitUntil: "domcontentloaded" });
  temaNoDomContentLoaded = await page.evaluate(() => (window as unknown as { __temaInicial: string | null }).__temaInicial);
  expect(temaNoDomContentLoaded).toBe("escuro");
});

test("Automático segue o aparelho e reage à troca com o app aberto", async ({ page }) => {
  await page.addInitScript((c) => localStorage.setItem(c, "automatico"), CHAVE);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/entrar");
  expect(await temaDaPagina(page)).toBe("escuro");
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => temaDaPagina(page)).toBe("claro");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => temaDaPagina(page)).toBe("escuro");
});

test("valor guardado inválido volta a Claro", async ({ page }) => {
  await page.addInitScript((c) => localStorage.setItem(c, "roxo"), CHAVE);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/entrar");
  expect(await temaDaPagina(page)).toBe("claro");
});

test("a impressão continua clara e os campos nativos ficam escuros na tela", async ({ page }) => {
  await page.addInitScript((c) => localStorage.setItem(c, "escuro"), CHAVE);
  await page.goto("/entrar");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("dark");
  await page.emulateMedia({ media: "print" });
  expect(await corDoFundo(page)).toBe("rgb(246, 243, 238)");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe("light");
});
