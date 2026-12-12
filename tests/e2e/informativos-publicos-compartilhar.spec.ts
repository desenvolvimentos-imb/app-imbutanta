// T037 (História 3 da 008): o administrador marca "público" sabendo o que isso significa e copia o link. O visitante
// é um contexto SEM sessão. Só dados fictícios.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarInformativoDireto, criarMinisterio, criarPessoa, diaEm, haDias, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, px: Pessoa;
let X: { id: string; nome: string };

test.beforeAll(async () => {
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  px = await criarPessoa("Px", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

test.beforeEach(async () => {
  await limparInformativos();
});

const CAIXA = (page: Page) => page.getByLabel("Público (visível na internet, sem login)");

async function visitante(browser: Browser) {
  const contexto = await browser.newContext();
  return { contexto, pagina: await contexto.newPage() };
}

async function publicoNoBanco(id: string) {
  const { data, error } = await clienteAdmin().from("informativos").select("publico, editado_em").eq("id", id).single();
  if (error) throw error;
  return data as { publico: boolean; editado_em: string | null };
}

test("(a) em informativo novo: aviso de internet, recomendação de dados pessoais, Cancelar não grava", async ({ page }) => {
  const titulo = `Novo público ${sufixo}`;
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar/novo");
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Texto", { exact: true }).fill("Texto fictício.");
  await page.getByLabel("Para quem é").selectOption("geral");

  await CAIXA(page).click();
  const alerta = page.getByRole("alertdialog");
  await expect(alerta).toContainText("ficará visível na internet, a qualquer pessoa, assim que for publicado");
  await expect(alerta).toContainText("Não inclua dados pessoais");
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

  await alerta.getByRole("button", { name: "Cancelar" }).click();
  await expect(CAIXA(page)).not.toBeChecked();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(/\/informativos\/gerenciar\/[0-9a-f-]{36}/);
  const { data } = await clienteAdmin().from("informativos").select("publico").eq("titulo", titulo).single();
  expect(data?.publico).toBe(false);
});

test("(b) em informativo já publicado: o aviso diz que já está publicado e, ao confirmar, aparece na página pública sem mudar 'editado em'", async ({ page, browser }) => {
  const titulo = `Já publicado ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: false, publicadoEm: haDias(3) });
  const { contexto, pagina } = await visitante(browser);

  await pagina.goto("/informativos-publicos");
  await expect(pagina.getByText(titulo)).toHaveCount(0); // controle: ainda não aparece

  await entrarCom(page, adm.email);
  await page.goto(`/informativos/gerenciar/${id}`);
  await CAIXA(page).click();
  const alerta = page.getByRole("alertdialog");
  await expect(alerta).toContainText("já está publicado");
  await expect(alerta).toContainText("passa a aparecer na página pública");
  await expect(alerta).toContainText("dados pessoais");
  await alerta.getByRole("button", { name: "Marcar como público" }).click();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();

  const depois = await publicoNoBanco(id);
  expect(depois.publico).toBe(true);
  expect(depois.editado_em, "marcar como público não conta como edição").toBeNull();

  await pagina.goto("/informativos-publicos");
  await expect(pagina.getByRole("link", { name: new RegExp(titulo) })).toBeVisible();
  await contexto.close();
});

test("(c) em arquivado: a variante 'assim que for publicado de novo'", async ({ page }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Arquivado ${sufixo}`, situacao: "arquivado", publicadoEm: haDias(20) });
  await entrarCom(page, adm.email);
  await page.goto(`/informativos/gerenciar/${id}`);
  await CAIXA(page).click();
  await expect(page.getByRole("alertdialog")).toContainText("assim que for publicado de novo");
});

test("(d) rascunho marcado público não aparece e aparece depois de publicado", async ({ page, browser }) => {
  const titulo = `Rascunho público ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, situacao: "rascunho", publico: true });
  const { contexto, pagina } = await visitante(browser);

  await pagina.goto("/informativos-publicos");
  await expect(pagina.getByText(titulo)).toHaveCount(0);
  expect((await pagina.goto(`/informativos-publicos/${id}`))?.status()).toBe(404);

  await entrarCom(page, adm.email);
  await page.goto(`/informativos/gerenciar/${id}`);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect.poll(async () => (await clienteAdmin().from("informativos").select("situacao").eq("id", id).single()).data?.situacao).toBe("publicado");

  await pagina.goto("/informativos-publicos");
  await expect(pagina.getByRole("link", { name: new RegExp(titulo) })).toBeVisible();
  await contexto.close();
});

test("(e,g) 'Copiar link público' só no geral, público e publicado; copia o endereço e ele abre sem login", async ({ page, browser, context }) => {
  const t = (c: string) => `${c} ${sufixo}`;
  const idOk = await criarInformativoDireto({ ministerioId: null, titulo: t("Vale"), publico: true });
  await criarInformativoDireto({ ministerioId: null, titulo: t("Rascunho"), publico: true, situacao: "rascunho" });
  await criarInformativoDireto({ ministerioId: null, titulo: t("Arquivado"), publico: true, situacao: "arquivado", publicadoEm: haDias(20) });
  await criarInformativoDireto({ ministerioId: null, titulo: t("Vencido"), publico: true, validade: diaEm(-1), publicadoEm: haDias(20) });
  await criarInformativoDireto({ ministerioId: X.id, titulo: t("Ministério"), publico: false });
  await criarInformativoDireto({ ministerioId: null, titulo: t("Interno"), publico: false });

  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");

  for (const c of ["Rascunho", "Arquivado", "Vencido", "Ministério", "Interno"]) {
    const item = page.getByTestId("item-gestao").filter({ hasText: t(c) });
    await expect(item, c).toHaveCount(1);
    await expect(item.getByRole("button", { name: /Copiar link público/ }), `${c} não tem o botão`).toHaveCount(0);
  }
  const item = page.getByTestId("item-gestao").filter({ hasText: t("Vale") });
  const botao = item.getByRole("button", { name: `Copiar link público: ${t("Vale")}` });
  await expect(botao).toBeVisible();
  const caixa = await botao.boundingBox();
  expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(48);

  await botao.click();
  await expect(item.getByRole("status")).toHaveText("Link copiado.");
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiado).toBe(`${new URL(page.url()).origin}/informativos-publicos/${idOk}`);

  const { contexto, pagina } = await visitante(browser);
  await pagina.goto(copiado);
  await expect(pagina.getByRole("heading", { level: 1 })).toHaveText(t("Vale"));
  await contexto.close();
});

test("(e) sem permissão da área de transferência, o endereço aparece num campo para copiar à mão", async ({ page }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Manual ${sufixo}`, publico: true });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("recusado")) }, configurable: true });
  });
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");
  await page.getByRole("button", { name: `Copiar link público: Manual ${sufixo}` }).click();
  const campo = page.getByLabel("Copie o link abaixo");
  await expect(campo).toHaveValue(`${new URL(page.url()).origin}/informativos-publicos/${id}`);
  await expect(page.getByText("Link copiado.")).toHaveCount(0);
});

test("(f) líder e membro não veem o botão nem a opção 'público'", async ({ page }) => {
  await criarInformativoDireto({ ministerioId: X.id, titulo: `Do X ${sufixo}`, publico: false });
  await criarInformativoDireto({ ministerioId: null, titulo: `Geral ${sufixo}`, publico: true });
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar");
  await expect(page.getByRole("button", { name: /Copiar link público/ })).toHaveCount(0);
  await page.goto("/informativos/gerenciar/novo");
  await expect(CAIXA(page)).toHaveCount(0);
  await page.goto("/informativos");
  await expect(page.getByRole("button", { name: /Copiar link público/ })).toHaveCount(0);
  void px;
});
