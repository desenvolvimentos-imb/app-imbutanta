// 030 (PR 2, T036): incluir uma referência pelo seletor no texto de um aviso. Quem escreve escolhe livro, capítulo e versículos (menos de 30 s,
// sem digitar a referência), o texto legível entra no cursor, e quem lê o aviso vê o link. Pessoa e aviso 100% FICTÍCIOS; sem comparar texto bíblico.
import { expect, test } from "@playwright/test";
import { criarPessoa } from "./ajuda/avisos";
import { entrarCom } from "./ajuda/login";

const sufixo = `${Date.now()}`.slice(-8);

test("o seletor insere a referência no cursor; o aviso salvo mostra o link", async ({ page }) => {
  const adm = await criarPessoa("Adm", sufixo, { administrador: true });
  await entrarCom(page, adm.email);
  await page.goto("/avisos/gerenciar/novo");
  await page.locator("select[name=escopo]").selectOption({ label: "Geral (toda a igreja)" });
  await page.getByLabel("Título", { exact: true }).fill(`Aviso do seletor ${sufixo}`);
  const texto = page.getByLabel("Texto", { exact: true });
  await texto.fill("Hoje vamos ler  e orar juntos.");
  await texto.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(15, 15)); // entre os dois espaços

  await page.getByRole("button", { name: "Incluir referência em Texto" }).click();
  const grupo = page.getByRole("group", { name: "Incluir referência bíblica" });
  await grupo.getByLabel("Livro").selectOption({ label: "João" });
  await grupo.getByLabel("Capítulo", { exact: true }).selectOption("3");
  await grupo.getByLabel("Do versículo").selectOption("16");
  await expect(grupo.getByText("Vai inserir: João 3.16")).toBeVisible();
  await grupo.getByRole("button", { name: "Inserir" }).click();

  await expect(texto).toHaveValue("Hoje vamos ler João 3.16 e orar juntos.");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(/\/avisos\/gerenciar\/[0-9a-f-]{36}\?alerta=/);
  const id = /\/avisos\/gerenciar\/([0-9a-f-]{36})/.exec(page.url())![1];

  await page.goto(`/avisos/gerenciar/${id}/visualizar`);
  await expect(page.locator("[data-referencia-biblica]")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Abrir João 3.16" })).toBeVisible();
});
