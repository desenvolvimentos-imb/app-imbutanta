import { createServerClient } from "@supabase/ssr";
import { expect, type Page } from "@playwright/test";
import { configLocal } from "./admin";
import { SENHA } from "./email";

/** Mesmo endereço de `baseURL` em playwright.config.ts (o cookie precisa valer para o app). */
const URL_DO_APP = "http://localhost:3000";

/**
 * Entra pela TELA de login com email/senha (contas do seed usam SENHA). Use só quando o objeto do teste é o próprio
 * fluxo de entrada (login, cadastro, erro de senha, recuperação); nos demais, `entrarCom` é mais rápido.
 */
export async function entrarPelaTela(page: Page, email: string, senha = SENHA, esperarSucesso = true) {
  await page.goto("/entrar");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  // Espera sair da tela de login (a ação é assíncrona); nos testes de falha, não espera.
  if (esperarSucesso) await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

/**
 * Pede a sessão à API de autenticação (como o navegador faria) e devolve os cookies EXATAMENTE como o app os grava:
 * quem monta nome, formato e pedaços é o próprio `@supabase/ssr`, então uma mudança de formato não quebra o atalho.
 * Devolve `null` se a API recusar (senha errada, conta inexistente): aí o teste cai no caminho da tela.
 */
async function cookiesDeSessao(email: string, senha: string, baseURL: string) {
  const { url, anon } = configLocal();
  const guardados = new Map<string, string>();
  const cliente = createServerClient(url, anon, {
    cookies: {
      getAll: () => [],
      setAll: (lista) => lista.forEach(({ name, value }) => guardados.set(name, value)),
    },
  });
  const { error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (error || guardados.size === 0) return null;
  return [...guardados].map(([name, value]) => ({ name, value, url: baseURL }));
}

/**
 * Deixa a pessoa logada no navegador do teste por ATALHO: sessão pela API + cookie, sem digitar na tela (feature 018).
 * Termina na raiz, que encaminha para a tela da pessoa, como depois de um login pela tela. Quando o teste quer ver o
 * ERRO de login (`esperarSucesso = false`) ou a API recusa a senha, usa a tela.
 */
export async function entrarCom(page: Page, email: string, senha = SENHA, esperarSucesso = true) {
  if (esperarSucesso) {
    // Página já usada (ex.: acabou de tocar em "Sair"): espera os pedidos em andamento terminarem, senão uma saída
    // ainda a caminho apagaria o cookie que vamos gravar.
    if (page.url() !== "about:blank") await page.waitForLoadState("networkidle");
    const cookies = await cookiesDeSessao(email, senha, URL_DO_APP);
    if (cookies) {
      await page.context().addCookies(cookies);
      await page.goto("/");
      await page.waitForURL((url) => !url.pathname.startsWith("/entrar") && url.pathname !== "/");
      return;
    }
  }
  await entrarPelaTela(page, email, senha, esperarSucesso);
}

export async function sairDoApp(page: Page) {
  await page.goto("/conta");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar/);
}
