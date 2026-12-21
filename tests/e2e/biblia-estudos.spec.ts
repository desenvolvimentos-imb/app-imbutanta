// 030 (PR 3, T036/T059): no ESTUDO, o autor inclui uma referência pelo seletor (a anotação é guardada no bloco de texto) e mantém um
// link indevido como texto para TODOS os leitores (e desfaz). Quem só lê não vê a ação. Pessoas e estudos 100% FICTÍCIOS;
// asserções estruturais (quantos links, que a anotação existe), nunca o texto bíblico.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarPessoa } from "./ajuda/avisos";
import { criarEstudoDireto } from "./ajuda/estudos";
import { entrarCom } from "./ajuda/login";

const sufixo = `${Date.now()}`.slice(-8);
const LINKS = "[data-referencia-biblica]";

test("o seletor insere a referência no bloco de texto e a anotação fica guardada no bloco", async ({ page }) => {
  const adm = await criarPessoa("Adm", sufixo, { administrador: true });
  await entrarCom(page, adm.email);
  await page.goto("/estudos/gerenciar/novo");
  await page.locator("select#escopo").selectOption({ label: "Da igreja (todos)" });
  await page.getByLabel("Título", { exact: true }).fill(`Estudo do seletor ${sufixo}`);
  await page.getByLabel("Resumo", { exact: true }).fill("Resumo fictício.");
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  const texto = page.getByLabel("Texto do bloco 1", { exact: true });
  await texto.fill("Hoje vamos ler  e orar juntos.");
  await texto.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(15, 15)); // entre os dois espaços

  await page.getByRole("button", { name: "Incluir referência em Texto do bloco 1" }).click();
  const grupo = page.getByRole("group", { name: "Incluir referência bíblica" });
  await grupo.getByLabel("Livro").selectOption({ label: "João" });
  await grupo.getByLabel("Capítulo", { exact: true }).selectOption("3");
  await grupo.getByLabel("Do versículo").selectOption("16");
  await expect(grupo.getByText("Vai inserir: João 3.16")).toBeVisible();
  await grupo.getByRole("button", { name: "Inserir" }).click();
  await expect(texto).toHaveValue("Hoje vamos ler João 3.16 e orar juntos.");

  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await page.waitForURL(/\/estudos\/gerenciar\/[0-9a-f-]{36}(\?|$)/);
  const id = /\/estudos\/gerenciar\/([0-9a-f-]{36})/.exec(page.url())![1];

  const { data } = await clienteAdmin().from("blocos_estudo").select("referencias_biblicas").eq("estudo_id", id).eq("tipo", "texto");
  expect(data).toHaveLength(1);
  expect(data![0].referencias_biblicas).toHaveLength(1);
  expect(data![0].referencias_biblicas[0]).toMatchObject({ tipo: "referencia" });

  await page.goto(`/estudos/gerenciar/${id}/visualizar`);
  await expect(page.locator(LINKS)).toHaveCount(1);
});

test("manter como texto vale para todos os leitores do estudo; voltar a ligar desfaz; quem só lê não vê a ação", async ({ browser }) => {
  const adm = await criarPessoa("AdmE", sufixo, { administrador: true });
  const leitor = await criarPessoa("LeitorE", sufixo);
  const { id } = await criarEstudoDireto({ escopo: null, titulo: `Estudo de links ${sufixo}`, blocos: [{ tipo: "texto", texto: "Leia João 3:16 e Rm 8.28 neste domingo." }] });

  const lendo = await (await browser.newContext()).newPage();
  await entrarCom(lendo, leitor.email);
  await lendo.goto(`/estudos/${id}`);
  await expect(lendo.locator(LINKS)).toHaveCount(2);

  const autor = await (await browser.newContext()).newPage();
  await entrarCom(autor, adm.email);
  await autor.goto(`/estudos/gerenciar/${id}/visualizar`);
  const lista = autor.getByTestId("referencias-do-estudo");
  await expect(lista.getByRole("listitem")).toHaveCount(2);

  await lista.getByRole("button", { name: "Manter como texto: Rm 8.28" }).click();
  await expect(lista.getByRole("button", { name: "Voltar a ligar: Rm 8.28" })).toBeVisible();
  await expect(autor.locator(LINKS)).toHaveCount(1);
  await lendo.reload();
  await expect(lendo.locator(LINKS)).toHaveCount(1);
  await expect(lendo.getByText("Rm 8.28", { exact: false })).toBeVisible();

  await lista.getByRole("button", { name: "Voltar a ligar: Rm 8.28" }).click();
  await expect(lista.getByRole("button", { name: "Manter como texto: Rm 8.28" })).toBeVisible();
  await lendo.reload();
  await expect(lendo.locator(LINKS)).toHaveCount(2);

  await lendo.goto(`/estudos/gerenciar/${id}/visualizar`);
  await expect(lendo.getByTestId("referencias-do-estudo")).toHaveCount(0);
});
