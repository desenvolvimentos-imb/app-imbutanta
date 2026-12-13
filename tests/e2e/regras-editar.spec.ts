// T037 (006, História 1): o líder cria a versão em edição, altera as regras (parâmetros, classificação,
// ativação, prioridades, observação), com erros e confirmações em português, sem afetar a geração (a vigente
// continua a versão 1). Em celular emulado, só com pessoas fictícias.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

async function abrirRegras(page: Page, ministerioId: string) {
  await page.goto(`/ministerios/${ministerioId}/louvor/regras`);
  await expect(page.getByRole("heading", { name: "Regras do Louvor", level: 1 })).toBeVisible();
}

async function comecarEdicao(page: Page, ministerioId: string) {
  await abrirRegras(page, ministerioId);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
}

const editar = (page: Page, titulo: RegExp) => page.getByRole("link", { name: titulo }).click();

/** O limite mensal da versão publicada mais recente (a vigente), lido direto do banco local. */
async function limiteMensalDaVigente(ministerioId: string) {
  const admin = clienteAdmin();
  const { data: v } = await admin.from("versoes_regras").select("id").eq("ministerio_id", ministerioId).not("numero", "is", null).order("numero", { ascending: false }).limit(1).single();
  const { data: r } = await admin.from("regras_ministerio").select("parametros, classificacao").eq("versao_id", v!.id).eq("codigo", "limite_mensal").single();
  return { preferido: (r!.parametros as { preferido: number }).preferido, classificacao: r!.classificacao as string };
}

test("sem edição a tela explica e oferece começar; com edição a vigente continua a mesma", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await abrirRegras(page, c.ministerioId);
  await expect(page.getByText(/Nada em edição/)).toBeVisible();
  await expect(page.getByText(/ela nasce como uma cópia da versão vigente e só vale quando você publicar/)).toBeVisible();

  await comecarEdicao(page, c.ministerioId);
  await expect(page.getByText(/a partir da versão 1/)).toBeVisible();
  await expect(page.getByText("Sem erros")).toBeVisible();
  await expect(page.getByText("Nenhuma regra alterada")).toBeVisible();
  // Agora cada regra tem o link de editar
  await expect(page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ })).toBeVisible();
});

test("com edição aberta: 'Continuar editando', a lista do que já mudou com 'Editar' e a edição antes da vigente", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await expect(page.getByRole("link", { name: "Continuar editando" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "O que já mudou nesta edição" })).toHaveCount(0); // nada alterado ainda

  await editar(page, /Editar regra: Limite de participações por pessoa/);
  await page.getByLabel("Limite de participações por pessoa no mês").fill("1");
  await expect(page.getByText(/O limite é de uma participação por pessoa no mês/).first()).toBeVisible(); // singular
  await page.getByRole("button", { name: "Salvar regra" }).click();

  await expect(page.getByRole("heading", { name: "O que já mudou nesta edição" })).toBeVisible();
  // A regra alterada tem atalho direto, perto do topo, e o atalho leva ao formulário dela.
  const atalho = page.locator("#titulo-edicao").locator("..").getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ });
  await expect(atalho).toBeVisible();
  // A edição vem antes da vigente na página.
  const ordem = await page.evaluate(() => {
    const posicao = (id: string) => document.getElementById(id)!.compareDocumentPosition(document.getElementById("titulo-vigente")!);
    return posicao("titulo-edicao") & Node.DOCUMENT_POSITION_FOLLOWING;
  });
  expect(ordem).toBeTruthy();
  await atalho.click();
  await expect(page.getByLabel("Limite de participações por pessoa no mês")).toHaveValue("1");
});

test("alterar o limite mensal para três: a edição diz 'três', a vigente continua 'duas'", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await editar(page, /Editar regra: Limite de participações por pessoa/);

  await page.getByLabel("Limite de participações por pessoa no mês").fill("3");
  await expect(page.getByText(/O limite é de três participações por pessoa no mês/).first()).toBeVisible(); // pré-visualização
  await page.getByRole("button", { name: "Salvar regra" }).click();

  await expect(page.getByRole("heading", { name: "Regras do Louvor", level: 1 })).toBeVisible();
  await expect(page.getByText("1 regra alterada")).toBeVisible();
  await expect(page.getByText(/O limite é de três participações por pessoa no mês/)).toBeVisible();
  // A vigente (banco) continua com duas participações e como preferência: nada mudou para a geração.
  expect(await limiteMensalDaVigente(c.ministerioId)).toEqual({ preferido: 2, classificacao: "preferencia" });
  // A conferência e a geração seguem funcionando com a edição aberta
  await page.goto(`/ministerios/${c.ministerioId}/louvor/conferencia`);
  await expect(page.getByRole("heading", { name: "Resultado do mês", level: 1 })).toBeVisible();
});

test("regra essencial não pode ser desativada; composição vocal tem classificação fixa", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);

  await editar(page, /Editar regra: Quem pode ser escalada/);
  await expect(page.getByText("Regra essencial: não pode ser desativada.")).toBeVisible();
  await expect(page.getByLabel(/Regra ativa/)).toHaveCount(0);
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);

  await editar(page, /Editar regra: Composição vocal por sexo/);
  await expect(page.getByText(/Sempre obrigatória\./)).toBeVisible();
  await expect(page.getByLabel("Esta regra é")).toHaveCount(0); // sem opção de trocar a classificação
});

test("desativar a regra do Vocal 3 (obrigatória) pede confirmação e só grava depois de 'Entendi, alterar'", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await editar(page, /Editar regra: Limite de participações por função \(Vocal 3\)/);

  await page.getByLabel(/Regra ativa/).uncheck();
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("Esta mudança afrouxa uma regra obrigatória")).toBeVisible();
  await expect(page.getByText(/Vocal 3 como função poderá ser escalada mais de uma vez por mês/)).toBeVisible();
  // Ainda não gravou: a regra continua ativa no banco
  const admin = clienteAdmin();
  const emEdicao = async () => {
    const { data: v } = await admin.from("versoes_regras").select("id").eq("ministerio_id", c.ministerioId).is("numero", null).single();
    const { data: r } = await admin.from("regras_ministerio").select("ativa").eq("versao_id", v!.id).eq("codigo", "vocal3_complementar").single();
    return r!.ativa as boolean;
  };
  expect(await emEdicao()).toBe(true);

  await page.getByRole("button", { name: "Entendi, alterar" }).click();
  await expect(page.getByText("Desativada").first()).toBeVisible();
  expect(await emEdicao()).toBe(false);
});

test("limite negativo e observação com nome de participante são recusados, em português", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await editar(page, /Editar regra: Limite de participações por pessoa/);

  await page.getByLabel("Limite de participações por pessoa no mês").fill("-1");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toContainText("informe um número de 0 a 10");

  await page.getByLabel("Limite de participações por pessoa no mês").fill("2");
  await page.getByLabel(/Explique, se quiser/).fill(`Pedido de ${c.pessoas[0].nome}`);
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toContainText("cita o nome de um participante");
});

test("trocar a classificação do limite mensal para obrigatória e escrever uma observação", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await editar(page, /Editar regra: Limite de participações por pessoa/);

  await expect(page.getByText("Pode passar do limite para")).toBeVisible();
  await page.getByLabel("Esta regra é").selectOption("obrigatoria");
  await expect(page.getByText("Pode passar do limite para")).toHaveCount(0); // campo só vale em preferência
  await page.getByLabel(/Explique, se quiser/).fill("Evita sobrecarregar quem já serviu duas vezes no mês.");
  await page.getByRole("button", { name: "Salvar regra" }).click(); // endurecer não pede confirmação

  await expect(page.getByText(/é obrigatório: a geração nunca o ultrapassa/)).toBeVisible();
  await expect(page.getByText("Evita sobrecarregar quem já serviu duas vezes no mês.")).toBeVisible();
  expect(await limiteMensalDaVigente(c.ministerioId)).toEqual({ preferido: 2, classificacao: "preferencia" });
});

test("reordenar a lista de prioridades mantém 'regras obrigatórias' em primeiro", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await editar(page, /Editar regra: Ordem de prioridade em caso de conflito/);

  await expect(page.getByText("Regras obrigatórias (sempre em primeiro)")).toBeVisible();
  await page.getByRole("button", { name: "Subir: ao menos uma pessoa no Áudio" }).click();
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText(/depois ao menos uma pessoa no Áudio, o preenchimento das vagas principais/)).toBeVisible();
});

test("duas pessoas na mesma regra: quem salva depois recebe 'Recarregue a página'", async ({ page, browser }) => {
  test.setTimeout(90_000); // dois logins e duas telas
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await editar(page, /Editar regra: Limite de participações por pessoa/);
  await expect(page.getByLabel("Limite de participações por pessoa no mês")).toBeVisible(); // a navegação terminou
  const urlDaRegra = page.url();

  // A outra pessoa (administrador) salva a mesma regra primeiro
  const outro = await browser.newContext({ ...test.info().project.use });
  const paginaDoOutro = await outro.newPage();
  await entrarCom(paginaDoOutro, "admin@teste.local");
  await paginaDoOutro.goto(urlDaRegra);
  await paginaDoOutro.getByLabel("Limite de participações por pessoa no mês").fill("4");
  await paginaDoOutro.getByRole("button", { name: "Salvar regra" }).click();
  await expect(paginaDoOutro.getByRole("heading", { name: "Regras do Louvor", level: 1 })).toBeVisible();
  await outro.close();

  await page.getByLabel("Limite de participações por pessoa no mês").fill("3");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Esta regra foi alterada por outra pessoa. Recarregue a página antes de salvar." })).toBeVisible();
});

test("descartar a edição pede confirmação e a vigente não muda", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await comecarEdicao(page, c.ministerioId);
  await page.getByRole("button", { name: "Descartar a edição" }).click();
  await expect(page.getByText(/A versão em edição será apagada, com todas as alterações/)).toBeVisible();
  await page.getByRole("button", { name: "Descartar a edição" }).click();
  await expect(page.getByText(/Nada em edição/)).toBeVisible();
  expect(await limiteMensalDaVigente(c.ministerioId)).toEqual({ preferido: 2, classificacao: "preferencia" });
});
