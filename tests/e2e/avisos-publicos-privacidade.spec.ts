// T057 (RF-024, CS-007 da 008): a página pública não pede cadastro, não usa cookies de acompanhamento e não chama
// ninguém de fora. Contexto LIMPO. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarAvisoDireto, criarPessoa, limparAvisos } from "./ajuda/avisos";

const sufixo = `${Date.now()}`.slice(-8);

test.beforeEach(async () => {
  await limparAvisos();
});

async function percorrer(page: Page, ids: { publico: string; indisponivel: string }) {
  const externas: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (!["localhost:3000", "127.0.0.1:3000"].includes(url.host) && url.protocol.startsWith("http")) externas.push(r.url());
  });
  await page.goto("/avisos-publicos");
  await page.getByRole("link", { name: /Visível/ }).click();
  await page.goto(`/avisos-publicos/${ids.publico}`);
  await page.waitForLoadState("networkidle");
  await page.goto(`/avisos-publicos/${ids.indisponivel}`);
  await page.request.get(`/avisos-publicos/${ids.publico}/imagem?t=leitura`);
  return externas;
}

test("visitante: nenhum cookie, nenhum armazenamento e nenhuma requisição a outro domínio", async ({ page, context }) => {
  const publico = await criarAvisoDireto({ ministerioId: null, titulo: `Visível ${sufixo}`, publico: true, comImagem: true });
  const indisponivel = await criarAvisoDireto({ ministerioId: null, titulo: `Interno ${sufixo}`, publico: false });

  const externas = await percorrer(page, { publico, indisponivel });
  expect(externas, "requisições a outros domínios").toEqual([]);
  expect(await context.cookies(), "cookies").toEqual([]);
  const armazenamento = await page.evaluate(() => ({ local: localStorage.length, sessao: sessionStorage.length }));
  expect(armazenamento).toEqual({ local: 0, sessao: 0 });
});

test("a imagem pública não define cookie", async ({ request }) => {
  const publico = await criarAvisoDireto({ ministerioId: null, titulo: `Imagem ${sufixo}`, publico: true, comImagem: true });
  const resposta = await request.get(`/avisos-publicos/${publico}/imagem?t=miniatura`);
  expect(resposta.status()).toBe(200);
  expect(resposta.headers()["set-cookie"]).toBeUndefined();
});

test("membro logado: a página pública não grava nada novo além do que o app já gravou", async ({ page, context }) => {
  const membro = await criarPessoa("Mb", sufixo);
  const publico = await criarAvisoDireto({ ministerioId: null, titulo: `Visível ${sufixo}`, publico: true, comImagem: true });
  const indisponivel = await criarAvisoDireto({ ministerioId: null, titulo: `Interno ${sufixo}`, publico: false });

  await entrarCom(page, membro.email);
  const antes = (await context.cookies()).map((c) => `${c.name}=${c.value}`).sort();
  const externas = await percorrer(page, { publico, indisponivel });
  const depois = (await context.cookies()).map((c) => `${c.name}=${c.value}`).sort();
  expect(externas).toEqual([]);
  expect(depois, "os cookies não mudam por visitar a página pública").toEqual(antes);
});
