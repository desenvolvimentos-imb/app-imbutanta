// 030 (PR 5, T044/T045): Bíblia sem internet, PRIVADA. Só capítulos que a pessoa JÁ LEU (com aceite) neste aparelho; capítulo não lido avisa; a saída da
// conta apaga tudo. Conta 100% FICTÍCIA. Asserções estruturais (quantos versículos, que aviso aparece), nunca o texto bíblico.
// Precisa do corpus importado (fora do Git) e do service worker (só no build de produção): sem o corpus o teste é pulado, como o da retomada de posição.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom, sairDoApp } from "./ajuda/login";

async function corpusImportado(): Promise<boolean> {
  const { count } = await clienteAdmin().from("biblia_versiculos").select("*", { count: "exact", head: true });
  return (count ?? 0) > 0;
}

async function pessoaAprovada() {
  const admin = clienteAdmin();
  const email = emailNovo("biblia.offline");
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome: `Offline ${Date.now()}` } });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  return { email };
}

const chavesGuardadas = (page: Page) => page.evaluate(async (): Promise<string[]> => {
  const banco = await new Promise<IDBDatabase>((ok, erro) => {
    const r = indexedDB.open("imbutanta-biblia-pessoal");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
  if (!banco.objectStoreNames.contains("capitulos")) return [];
  const chaves = await new Promise<string[]>((ok) => {
    const c = banco.transaction("capitulos").objectStore("capitulos").getAllKeys();
    c.onsuccess = () => ok(c.result.map(String));
  });
  banco.close();
  return chaves;
});

test("sem internet: reabre o capítulo já lido, avisa o que não foi lido e a saída da conta apaga tudo", async ({ page, context }) => {
  test.skip(!(await corpusImportado()), "precisa do corpus da BLIVRE importado (dados-locais/, fora do Git)");
  const { email } = await pessoaAprovada();
  await entrarCom(page, email);
  await page.goto("/biblia");
  await page.getByRole("button", { name: "Aceitar" }).click();
  await expect(page.getByRole("button", { name: "Aceitar" })).toHaveCount(0);

  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
  const versiculos = await page.getByRole("list", { name: "João 3" }).getByRole("listitem").count();
  expect(versiculos).toBeGreaterThan(0);
  // O capítulo lido fica guardado (o de Gênesis 1, da primeira abertura, também) e a tela neutra fica pronta para o service worker.
  await expect.poll(async () => (await chavesGuardadas(page)).some((c) => c.endsWith("|joao|3")), { timeout: 15_000 }).toBe(true);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).includes("tela-offline-v1")), { timeout: 15_000 }).toBe(true);
  await page.reload(); // a partir daqui o service worker controla a página
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page).toHaveURL(/\/biblia-offline/);
  const guardado = page.getByTestId("capitulo-guardado");
  await expect(guardado).toBeVisible();
  await expect(guardado.getByRole("list", { name: "João 3" }).getByRole("listitem")).toHaveCount(versiculos);
  await expect(page.locator("[data-atribuicao]")).toBeVisible(); // o crédito da versão acompanha o texto

  // Capítulo que a pessoa nunca leu: avisa com clareza, não inventa texto.
  await page.goto("/biblia?livro=joao&capitulo=4");
  await expect(page.getByTestId("capitulo-nao-guardado")).toContainText("ainda não foi guardado neste aparelho");
  await expect(page.getByTestId("capitulo-guardado")).toHaveCount(0);
  await expect(page.getByTestId("capitulos-guardados").getByRole("link", { name: "João 3" })).toBeVisible();

  // Saída da conta (com internet) apaga o que ficou no aparelho; sem internet de novo, não há nada para mostrar.
  await context.setOffline(false);
  await sairDoApp(page);
  await context.setOffline(true);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page).toHaveURL(/\/biblia-offline/);
  await expect(page.getByText("Nada guardado ainda.")).toBeVisible();
  await expect(page.getByTestId("capitulo-guardado")).toHaveCount(0);
  await context.setOffline(false);
});

test("sem aceite nada é guardado para ler sem internet", async ({ page }) => {
  test.skip(!(await corpusImportado()), "precisa do corpus da BLIVRE importado (dados-locais/, fora do Git)");
  const { email } = await pessoaAprovada();
  await entrarCom(page, email);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).filter((d) => d.name?.startsWith("imbutanta-biblia-pessoal")).length : 0))).toBe(0);
});

test("a tela neutra abre pública e sem nada guardado diz isso", async ({ page }) => {
  await page.goto("/biblia-offline");
  await expect(page.getByRole("heading", { level: 1, name: "Bíblia sem internet" })).toBeVisible();
  await expect(page.getByText("Nada guardado ainda.")).toBeVisible();
});
