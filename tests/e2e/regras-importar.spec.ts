// T089 (006, História 6): importar o arquivo devolvido pela IA: valida, mostra as diferenças em texto e só substitui a
// versão em edição depois de confirmar; a vigente nunca muda; arquivos com problemas não importam nada.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { entrarCom } from "./ajuda/login";

type Arquivo = { formato: string; versao_formato: number; regras: { codigo: string; tipo: string; classificacao: string; parametros: Record<string, unknown>; ordem: number; ativa: boolean; observacao: string | null }[] };

/** O arquivo das regras padrão do Louvor, escrito à mão a partir do banco local (a versão 1). */
async function arquivoDaVersao1(ministerioId: string): Promise<Arquivo> {
  const admin = clienteAdmin();
  const { data: v } = await admin.from("versoes_regras").select("id").eq("ministerio_id", ministerioId).eq("numero", 1).single();
  const { data } = await admin.from("regras_ministerio").select("codigo, tipo, classificacao, parametros, ordem, ativa, observacao").eq("versao_id", v!.id).order("ordem");
  const regras = (data ?? []).map((r) => ({
    ...r,
    // Os padrões implícitos viram explícitos, como na exportação
    parametros: r.codigo === "vocal3_complementar" ? { ...(r.parametros as object), vaga_opcional: true, pode_ultrapassar_para: [] } : r.parametros,
  }));
  return { formato: "regras-escala-louvor", versao_formato: 1, regras } as Arquivo;
}

async function colar(page: Page, ministerioId: string, conteudo: string) {
  await page.goto(`/ministerios/${ministerioId}/louvor/regras/importar`);
  await expect(page.getByRole("heading", { name: "Importar regras", level: 1 })).toBeVisible();
  await page.getByLabel("Cole aqui o arquivo de regras devolvido pela IA").fill(conteudo);
  await page.getByRole("button", { name: "Validar" }).click();
}

async function limiteDaVigente(ministerioId: string) {
  const admin = clienteAdmin();
  const { data: v } = await admin.from("versoes_regras").select("id").eq("ministerio_id", ministerioId).not("numero", "is", null).order("numero", { ascending: false }).limit(1).single();
  const { data: r } = await admin.from("regras_ministerio").select("parametros").eq("versao_id", v!.id).eq("codigo", "limite_mensal").single();
  return (r!.parametros as { preferido: number }).preferido;
}

async function haEdicao(ministerioId: string) {
  const { count } = await clienteAdmin().from("versoes_regras").select("*", { count: "exact", head: true }).eq("ministerio_id", ministerioId).is("numero", null);
  return (count ?? 0) > 0;
}

test("o arquivo exportado, sem mexer, vem 'sem diferenças'; com um número alterado mostra a diferença, e cancelar não muda nada", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const arquivo = await arquivoDaVersao1(c.ministerioId);
  await entrarCom(page, "lider@teste.local");

  await colar(page, c.ministerioId, JSON.stringify(arquivo, null, 2));
  await expect(page.getByText(/Sem diferenças: o arquivo é igual às regras atuais/)).toBeVisible();

  arquivo.regras.find((r) => r.codigo === "limite_mensal")!.parametros.preferido = 4;
  await colar(page, c.ministerioId, JSON.stringify(arquivo));
  await expect(page.getByText("O arquivo é válido. Comparado com a versão vigente, ele muda:")).toBeVisible();
  await expect(page.getByText("limite de participações por pessoa no mês: de 2 para 4")).toBeVisible();
  // As diferenças são texto legível, sem JSON cru
  await expect(page.locator("section", { has: page.getByRole("heading", { name: "Diferenças" }) })).not.toContainText(/"parametros"|"escopo"|\{/);

  // Sem confirmar (ao sair da tela), nada muda
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  expect(await haEdicao(c.ministerioId)).toBe(false);
  expect(await limiteDaVigente(c.ministerioId)).toBe(2);
});

test("confirmar a importação coloca o conteúdo na edição; a vigente não muda; resposta dentro de cerca de código é aceita", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const arquivo = await arquivoDaVersao1(c.ministerioId);
  arquivo.regras.find((r) => r.codigo === "limite_mensal")!.parametros.preferido = 4;
  arquivo.regras.find((r) => r.codigo === "limite_mensal")!.observacao = "Pedido da liderança.";
  await entrarCom(page, "lider@teste.local");

  await colar(page, c.ministerioId, `\`\`\`json\n${JSON.stringify(arquivo, null, 2)}\n\`\`\``);
  await page.getByRole("button", { name: "Confirmar importação" }).click();
  await expect(page.getByText(/Importado para a versão em edição\. A versão vigente não mudou/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  await expect(page.getByText(/O limite é de quatro participações por pessoa no mês/)).toBeVisible();
  await expect(page.getByText("Pedido da liderança.")).toBeVisible();
  expect(await limiteDaVigente(c.ministerioId)).toBe(2);
});

test("com edição que tem alterações, avisa que ela será substituída", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const arquivo = await arquivoDaVersao1(c.ministerioId);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ }).click();
  await page.getByLabel("Limite de participações por pessoa no mês").fill("3");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();

  arquivo.regras.find((r) => r.codigo === "limite_mensal")!.parametros.preferido = 5;
  await colar(page, c.ministerioId, JSON.stringify(arquivo));
  await expect(page.getByText("Comparado com a versão em edição, ele muda:")).toBeVisible();
  await expect(page.getByText("limite de participações por pessoa no mês: de 3 para 5")).toBeVisible();
  await expect(page.getByText(/A versão em edição, que já tem alterações suas, será substituída pelo conteúdo do arquivo/)).toBeVisible();
  await page.getByRole("button", { name: "Confirmar importação" }).click();
  await expect(page.getByText(/O limite é de cinco participações por pessoa no mês/)).toBeVisible();
});

test("com edição aberta, a caixa de importar já traz o JSON da edição para continuar ajustando", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ }).click();
  await page.getByLabel("Limite de participações por pessoa no mês").fill("3");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();

  await page.getByRole("link", { name: "Editar o JSON / importar de uma IA" }).click();
  const caixa = page.getByLabel("Cole aqui o arquivo de regras devolvido pela IA");
  await expect(caixa).toHaveValue(/"formato": "regras-escala-louvor"/);
  const arquivo = JSON.parse(await caixa.inputValue());
  expect(arquivo.regras.find((r: { codigo: string }) => r.codigo === "limite_mensal").parametros.preferido).toBe(3);
  await page.getByRole("button", { name: "Validar" }).click();
  await expect(page.getByText("Sem diferenças: o arquivo é igual às regras atuais.")).toBeVisible();
});

test("arquivos com problemas não importam nada e apontam regra e campo em português", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const base = await arquivoDaVersao1(c.ministerioId);
  const copia = () => JSON.parse(JSON.stringify(base)) as Arquivo;
  await entrarCom(page, "lider@teste.local");
  const problemas = () => page.getByRole("alert").filter({ hasText: "O arquivo tem problemas e não foi importado" });

  const tipo = copia();
  tipo.regras.push({ codigo: "nova_agenda", tipo: "agenda", classificacao: "preferencia", parametros: {}, ordem: 13, ativa: true, observacao: null });
  await colar(page, c.ministerioId, JSON.stringify(tipo));
  await expect(problemas()).toContainText("Um tipo novo de regra exige desenvolvimento do aplicativo e não pode ser criado por arquivo".replace("por arquivo", "por aqui"));

  const negativo = copia();
  negativo.regras.find((r) => r.codigo === "limite_mensal")!.parametros.preferido = -1;
  await colar(page, c.ministerioId, JSON.stringify(negativo));
  await expect(problemas()).toContainText("Regra “limite_mensal”, campo “Limite de participações por pessoa no mês”: informe um número de 0 a 10.");

  const repetido = copia();
  repetido.regras.push({ ...repetido.regras[5], ordem: 14 });
  await colar(page, c.ministerioId, JSON.stringify(repetido));
  await expect(problemas()).toContainText("O código “limite_mensal” aparece duas vezes.");

  const funcao = copia();
  funcao.regras.find((r) => r.codigo === "vocal3_complementar")!.parametros.funcao = "Contrabaixo";
  await colar(page, c.ministerioId, JSON.stringify(funcao));
  await expect(problemas()).toContainText("a função “Contrabaixo” não existe neste ministério");

  const idade = copia();
  (idade.regras[0] as unknown as Record<string, unknown>).idade = 30;
  await colar(page, c.ministerioId, JSON.stringify(idade));
  await expect(problemas()).toContainText("o campo “idade” não existe no arquivo de regras");

  const nome = copia();
  nome.regras.find((r) => r.codigo === "limite_mensal")!.observacao = `Pedido de ${c.pessoas[0].nome}`;
  await colar(page, c.ministerioId, JSON.stringify(nome));
  await expect(problemas()).toContainText("cita o nome de um participante");

  await colar(page, c.ministerioId, "Claro, aqui está: {");
  await expect(problemas()).toContainText("Copie só o trecho que começa em { e termina em }.");

  expect(await haEdicao(c.ministerioId)).toBe(false); // nada foi importado
});

test("regra do conjunto ausente do arquivo aparece como desativada; essencial ausente recusa; afrouxar mostra a consequência", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const base = await arquivoDaVersao1(c.ministerioId);
  await entrarCom(page, "lider@teste.local");

  const semAfinidade = { ...base, regras: base.regras.filter((r) => r.codigo !== "afinidade_familiar") };
  await colar(page, c.ministerioId, JSON.stringify(semAfinidade));
  await expect(page.getByRole("heading", { name: /Regras desativadas \(1\)/ })).toBeVisible();
  await expect(page.getByText("regra desativada", { exact: true })).toBeVisible(); // a regra do conjunto não some: aparece desativada

  const semEssencial = { ...base, regras: base.regras.filter((r) => r.codigo !== "elegibilidade") };
  await colar(page, c.ministerioId, JSON.stringify(semEssencial));
  await expect(page.getByRole("alert").filter({ hasText: "não foi importado" })).toContainText("A regra essencial “elegibilidade” não está no arquivo ou está desativada.");

  const afrouxa = JSON.parse(JSON.stringify(base)) as Arquivo;
  afrouxa.regras.find((r) => r.codigo === "vocal3_complementar")!.classificacao = "preferencia";
  await colar(page, c.ministerioId, JSON.stringify(afrouxa));
  await expect(page.getByText(/Vocal 3 como função poderá ser escalada mais de uma vez por mês/)).toBeVisible();
  await expect(page.getByText("classificação: de obrigatória para preferência")).toBeVisible();
});
