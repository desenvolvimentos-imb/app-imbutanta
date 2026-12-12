// T059 (História 4 da 007): "fixado" (limite de 3 por escopo, com aviso e a lista dos 3) e validade, no celular.
// Só dados fictícios (ADR 0010).
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarInformativoDireto, criarMinisterio, criarPessoa, diaEm, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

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

const URL_EDICAO = /\/informativos\/gerenciar\/[0-9a-f-]{36}\?(aviso|erro)=/;

async function preencher(page: Page, titulo: string) {
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Texto", { exact: true }).fill("Texto fictício.");
}

async function tresFixados(rotulo: string) {
  const titulos = [1, 2, 3].map((n) => `${rotulo} fixado ${n} ${sufixo}`);
  for (const [i, titulo] of titulos.entries()) {
    await criarInformativoDireto({ ministerioId: X.id, fixado: true, titulo, publicadoEm: new Date(Date.now() - (i + 1) * 3600_000).toISOString() });
  }
  return titulos;
}

test("com 3 fixados no ministério, publicar o 4º fixado avisa, lista os 3 com link e nada é publicado", async ({ page }) => {
  const fixados = await tresFixados("Lista");
  const novo = `Quarto fixado ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await preencher(page, novo);
  await page.getByLabel("Fixado (fica no topo da lista)").check();
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await page.waitForURL(URL_EDICAO);

  await expect(page.getByTestId("situacao-informativo")).toContainText("Rascunho");
  const alerta = page.getByRole("alert", { name: "Já há 3 informativos fixados neste escopo" });
  await expect(alerta).toBeVisible();
  for (const titulo of fixados) await expect(alerta.getByRole("link", { name: `Editar “${titulo}”` })).toBeVisible();

  // desafixa um deles pelo link do aviso; depois o rascunho publica
  await alerta.getByRole("link", { name: `Editar “${fixados[2]}”` }).click();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(fixados[2]); // a outra página já abriu
  await page.getByLabel("Fixado (fica no topo da lista)").uncheck();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();

  const { data } = await clienteAdmin().from("informativos").select("id").eq("titulo", novo).single();
  await page.goto(`/informativos/gerenciar/${data!.id}`);
  await page.getByRole("button", { name: "Publicar", exact: true }).first().click();
  await expect(page.getByTestId("situacao-informativo")).toContainText("Publicado");

  // o participante vê os fixados no topo da lista
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: new RegExp(novo) })).toContainText("Fixado");
  await expect(page.getByRole("link", { name: new RegExp(fixados[2]) })).not.toContainText("Fixado");
});

test("fixar um informativo já publicado além do limite mostra o aviso no formulário e preserva o que foi digitado", async ({ page }) => {
  await tresFixados("Edição");
  const id = await criarInformativoDireto({ ministerioId: X.id, titulo: `Solto ${sufixo}` });
  await entrarCom(page, lx.email);
  await page.goto(`/informativos/gerenciar/${id}`);
  await page.getByLabel("Título", { exact: true }).fill(`Solto editado ${sufixo}`);
  await page.getByLabel("Fixado (fica no topo da lista)").check();
  await page.getByRole("button", { name: "Salvar alterações" }).click();

  await expect(page.getByRole("alert", { name: "Já há 3 informativos fixados neste escopo" })).toBeVisible();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(`Solto editado ${sufixo}`);
  const { data } = await clienteAdmin().from("informativos").select("titulo, fixado").eq("id", id).single();
  expect(data).toEqual({ titulo: `Solto ${sufixo}`, fixado: false });
});

test("os limites são separados por escopo: o geral aceita fixar mesmo com 3 fixados no ministério", async ({ page }) => {
  await tresFixados("Escopo");
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar/novo");
  await page.getByLabel("Para quem é").selectOption("geral");
  await preencher(page, `Geral fixado ${sufixo}`);
  await page.getByLabel("Fixado (fica no topo da lista)").check();
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByText("Informativo publicado.")).toBeVisible();
});

test("validade: o formulário a recusa no passado, e o informativo vencido some da lista dos leitores", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await expect(page.getByText("O informativo aparece até o fim deste dia e depois vai para Arquivados.")).toBeVisible();
  await preencher(page, `Vence ${sufixo}`);
  await page.getByLabel("Validade (opcional)").fill(diaEm(-1));
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("A validade não pode ser anterior a hoje.").first()).toBeVisible();

  // com a validade de amanhã: publica e aparece
  await page.getByLabel("Validade (opcional)").fill(diaEm(1));
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByText("Informativo publicado.")).toBeVisible();
  const id = /gerenciar\/([0-9a-f-]{36})/.exec(page.url())![1];
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: new RegExp(`Vence ${sufixo}`) })).toBeVisible();

  // a validade chega: o informativo vale como arquivado, sem ninguém mexer nele
  await clienteAdmin().from("informativos").update({ validade: diaEm(-1) }).eq("id", id);
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: new RegExp(`Vence ${sufixo}`) })).toHaveCount(0);
});
