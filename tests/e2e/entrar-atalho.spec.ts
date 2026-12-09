import { expect, test } from "@playwright/test";
import { entrarCom, sairDoApp } from "./ajuda/login";

// O atalho de login (feature 018) grava o cookie de sessão sem passar pela tela. Se o formato do cookie mudar numa
// atualização do Supabase, este teste acusa de uma vez (em vez de centenas de testes falharem sem explicação).
test("o atalho de login cria uma sessão que o app aceita e que o 'Sair' encerra", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await expect(page).toHaveURL(/\/inicio/);

  await page.goto("/minhas-escalas");
  await expect(page).toHaveURL(/\/minhas-escalas/);

  await sairDoApp(page);
  await page.goto("/minhas-escalas");
  await expect(page).toHaveURL(/\/entrar/);
});

test("senha errada no atalho cai na tela e mostra o erro de sempre", async ({ page }) => {
  await entrarCom(page, "membro@teste.local", "SenhaErrada1", false);
  await expect(page.locator("p[role=alert]")).toHaveText("Email ou senha incorretos.");
});
