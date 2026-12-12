// 024, história 4: líder cria, edita, cancela e exclui evento do próprio ministério. Pessoas e ministérios FICTÍCIOS, criados aqui.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { dataEmDias } from "./apoio/agenda";

let m: MatrizEstudos;
test.beforeAll(async () => {
  m = await montarMatrizEstudos();
});
test.afterEach(async () => {
  await clienteAdmin().from("eventos").delete().like("titulo", "Evento de teste UI%");
});

async function preencherBasico(page: Page, titulo: string) {
  await page.getByLabel("Título").fill(titulo);
  await page.getByLabel("Data", { exact: true }).fill(dataEmDias(10));
  await page.getByLabel("Início").fill("19:00");
}

test("o líder só vê o próprio ministério no seletor e cria o evento", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/agenda/gerenciar/novo");
  const opcoes = await page.getByLabel("Ministério").locator("option").allTextContents();
  expect(opcoes).not.toContain("Igreja toda");
  expect(opcoes).toContain(m.ministerios.X.nome);
  expect(opcoes).not.toContain(m.ministerios.Y.nome);
  await expect(page.getByText(/dados pessoais de outras pessoas, principalmente de crianças/)).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Avisar a igreja" })).not.toBeChecked();
  await page.getByLabel("Ministério").selectOption({ label: m.ministerios.X.nome });
  await preencherBasico(page, "Evento de teste UI criado");
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page).toHaveURL(/\/agenda\/[0-9a-f-]{36}\?alerta=criado/);
  await expect(page.getByRole("heading", { level: 1, name: "Evento de teste UI criado" })).toBeVisible();
  await expect(page.getByText("Evento criado.")).toBeVisible();
});

test("erros por campo não apagam o que foi escrito, e a prévia mostra o evento", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/agenda/gerenciar/novo");
  await page.getByLabel("Ministério").selectOption({ label: m.ministerios.X.nome });
  await page.getByLabel("Título").fill("   ");
  await page.getByLabel(/^Descrição/).fill("Texto que não pode sumir");
  await page.getByLabel("Data", { exact: true }).fill(dataEmDias(10));
  await page.getByLabel("Início").fill("19:00");
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page.getByText("Escreva o título do evento.")).toBeVisible();
  await expect(page.getByLabel(/^Descrição/)).toHaveValue("Texto que não pode sumir");
  await page.getByLabel("Título").fill("Evento de teste UI prévia");
  await page.getByRole("button", { name: "Ver prévia" }).click();
  await expect(page.getByTestId("previa-evento")).toContainText("Evento de teste UI prévia");
});

test("editar mostra 'editado em'; cancelar mantém visível como 'Cancelado'; excluir pede confirmação", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/agenda/gerenciar/novo");
  await page.getByLabel("Ministério").selectOption({ label: m.ministerios.X.nome });
  await preencherBasico(page, "Evento de teste UI ciclo");
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page).toHaveURL(/alerta=criado/);

  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByLabel("Local (opcional)").fill("Sala nova");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page).toHaveURL(/alerta=editado/);
  await expect(page.getByText(/Editado em/)).toBeVisible();
  await expect(page.getByText("Sala nova")).toBeVisible();

  await page.getByRole("button", { name: "Cancelar evento" }).click();
  await page.getByRole("button", { name: "Confirmar cancelamento" }).click();
  await expect(page.getByText("Evento cancelado.")).toBeVisible();
  await page.goto("/agenda");
  await expect(page.getByTestId("visao-lista").getByTestId("cartao-evento").filter({ hasText: "Evento de teste UI ciclo" })).toContainText("Cancelado");

  await page.getByTestId("visao-lista").getByRole("link", { name: /Evento de teste UI ciclo/ }).click();
  await page.getByRole("button", { name: "Excluir evento" }).click();
  await expect(page.getByText(/Não dá para desfazer/)).toBeVisible();
  await page.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect(page).toHaveURL(/\/agenda\/gerenciar\?alerta=excluido/);
  await expect(page.getByText("Evento excluído.")).toBeVisible();
});

test("edição ao mesmo tempo: o aviso aparece, o texto fica e 'Salvar mesmo assim' grava", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/agenda/gerenciar/novo");
  await page.getByLabel("Ministério").selectOption({ label: m.ministerios.X.nome });
  await preencherBasico(page, "Evento de teste UI conflito");
  await page.getByRole("button", { name: "Salvar evento" }).click();
  await expect(page).toHaveURL(/alerta=criado/);
  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByLabel(/^Descrição/).fill("Minha versão do texto");
  // Outra pessoa altera antes: a versão do banco sobe.
  const admin = clienteAdmin();
  const { data } = await admin.from("eventos").select("id, versao").eq("titulo", "Evento de teste UI conflito").single();
  await admin.from("eventos").update({ versao: data!.versao + 1, local: "Mudou por outra pessoa" }).eq("id", data!.id);
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText(/Alguém alterou este evento/)).toBeVisible();
  await expect(page.getByLabel(/^Descrição/)).toHaveValue("Minha versão do texto");
  await page.getByRole("button", { name: "Salvar mesmo assim" }).click();
  await expect(page).toHaveURL(/alerta=editado/);
  await expect(page.getByText("Minha versão do texto")).toBeVisible();
});

test("a tela Gerenciar busca por título e membro não entra", async ({ page, browser }) => {
  await entrarCom(page, m.atores.ADM.email);
  const admin = clienteAdmin();
  await admin.from("eventos").insert({ titulo: "Evento de teste UI buscável", tipo: "outro", primeira_data: dataEmDias(5) }).select("id").single().then(async ({ data }) => {
    await admin.from("ocorrencias_evento").insert({ evento_id: data!.id, data: dataEmDias(5), dia_inteiro: true });
  });
  await page.goto("/agenda/gerenciar");
  await page.getByLabel("Buscar por título").fill("buscável");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByRole("link", { name: "Evento de teste UI buscável" })).toBeVisible();
  await page.getByLabel("Buscar por título").fill("não existe isto");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByText("Nenhum evento encontrado.")).toBeVisible();

  const outro = await browser.newPage();
  await entrarCom(outro, m.atores.NM.email);
  await outro.goto("/agenda/gerenciar");
  await expect(outro).not.toHaveURL(/gerenciar/);
  await outro.close();
});
