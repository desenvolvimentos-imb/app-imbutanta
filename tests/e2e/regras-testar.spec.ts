// T052 (006, História 3): o líder testa as regras em edição sobre uma consulta, vê o resultado ao lado do da
// vigente com as diferenças destacadas, e NADA é criado ou alterado. Celular emulado, só pessoas fictícias.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

async function comecarEdicao(page: Page, ministerioId: string) {
  await page.goto(`/ministerios/${ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
}

/** Quantas linhas existem nas tabelas que o teste NÃO pode tocar. */
async function contagens(ministerioId: string) {
  const admin = clienteAdmin();
  const contar = async (tabela: string) => (await admin.from(tabela).select("*", { count: "exact", head: true }).eq("ministerio_id", ministerioId)).count ?? 0;
  return { escalas: await contar("escalas"), geracoes: await contar("geracoes_escala"), limitacoes: await contar("limitacoes_geracao"), excecoes: await contar("excecoes_do_lider") };
}

/** Marca todas as datas da consulta (espera a tela terminar de carregar antes de procurar as caixas). */
async function marcarTodasAsDatas(page: Page) {
  await expect(page.getByRole("checkbox").first()).toBeVisible();
  for (const caixa of await page.getByRole("checkbox").all()) await caixa.check();
}

/** Uma consulta com a única pessoa de Áudio disponível nas três primeiras datas do mês seguinte. */
async function cenarioDeAudio() {
  const c = await criarLouvorDeTeste(2);
  const [ana] = c.pessoas;
  await darAptidoes(c.admin, ana.id, [c.funcaoId("Áudio")]);
  const datas = domingosDoProximoMes(1).slice(0, 3);
  await criarConsultaDeTeste(c.admin, c.ministerioId, "Escala do teste", datas, { [ana.id]: "DDD" });
  return { ...c, datas };
}

test("sem edição, a tela de teste explica que é preciso começar uma edição", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/testar`);
  await expect(page.getByText(/Não há versão em edição/)).toBeVisible();
  await expect(page.getByRole("link", { name: "comece uma edição" })).toBeVisible();
});

test("edição com erros não pode ser testada e a tela lista os erros", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  // Estraga a regra direto no banco local (a tela de edição não deixaria gravar): limite negativo
  const { data: v } = await c.admin.from("versoes_regras").select("id").eq("ministerio_id", c.ministerioId).is("numero", null).single();
  await c.admin.from("regras_ministerio").update({ parametros: { escopo: "pessoa", preferido: -1, pode_ultrapassar_para: [] } }).eq("versao_id", v!.id).eq("codigo", "limite_mensal");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/testar`);
  await expect(page.getByText(/A versão em edição tem erros e não pode ser testada/)).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toContainText("informe um número de 0 a 10");
});

test("testar mostra vigente × edição com as diferenças e não cria nada", async ({ page }) => {
  test.setTimeout(90_000);
  const c = await cenarioDeAudio();
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  // Edição: limite mensal obrigatório (teto rígido de duas participações)
  await page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ }).click();
  await page.getByLabel("Esta regra é").selectOption("obrigatoria");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByRole("heading", { name: "Regras do Louvor", level: 1 })).toBeVisible();

  const antes = await contagens(c.ministerioId);
  await page.getByRole("link", { name: "Testar as regras" }).click();
  await page.getByRole("link", { name: /Escala do teste/ }).click();
  await marcarTodasAsDatas(page);
  await page.getByRole("button", { name: "Testar as regras" }).click();

  await expect(page.getByText(/Este teste não criou escalas nem mudou nada/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Regras vigentes (versão 1)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Regras em edição" })).toBeVisible();
  await expect(page.getByText(/1 vaga passou a ficar em aberto/)).toBeVisible();
  await expect(page.getByText(/de 3 para 2/)).toBeVisible(); // participações da única pessoa de Áudio
  // Nada foi criado ou alterado
  expect(await contagens(c.ministerioId)).toEqual(antes);
});

test("com a edição igual à vigente, o teste diz 'sem diferenças'", async ({ page }) => {
  const c = await cenarioDeAudio();
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/testar`);
  await page.getByRole("link", { name: /Escala do teste/ }).click();
  await expect(page.getByRole("checkbox").first()).toBeVisible();
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Testar as regras" }).click();
  await expect(page.getByText(/Sem diferenças/)).toBeVisible();
});

test("datas de meses diferentes são recusadas, como na geração", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const datas = [domingosDoProximoMes(1)[0], domingosDoProximoMes(2)[0]];
  await criarConsultaDeTeste(c.admin, c.ministerioId, "Dois meses", datas, {});
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/testar`);
  await page.getByRole("link", { name: /Dois meses/ }).click();
  await marcarTodasAsDatas(page);
  await expect(page.getByText("Todas as datas devem ser do mesmo mês.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Testar as regras" })).toBeDisabled();
});
