// T075 (006, História 2): o líder cria uma regra nova de um tipo conhecido (hoje, limite de participações por
// função), com código gerado, e os demais tipos mandam editar a existente. Celular emulado, só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

async function abrirNovaRegra(page: Page, ministerioId: string) {
  await page.goto(`/ministerios/${ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  await page.getByRole("link", { name: "Nova regra" }).click();
  await expect(page.getByRole("heading", { name: "Nova regra", level: 1 })).toBeVisible();
}

test("a lista de tipos mostra só o limite por função como disponível; os demais dizem 'edite a existente'", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await abrirNovaRegra(page, c.ministerioId);
  await expect(page.getByText(/exige\s+desenvolvimento do aplicativo e não pode ser criado por aqui/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Criar uma regra deste tipo: Limite de participações por função" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Criar uma regra deste tipo:/ })).toHaveCount(1);
  await expect(page.getByText("Já existe uma regra deste tipo: edite a existente.")).toHaveCount(10);
  // A regra que não muda a geração (036) não é oferecida nem para dizer "edite a existente"
  await expect(page.getByText("Instrumento antes do Áudio")).toHaveCount(0);
});

test("criar o limite por função para o Áudio: código gerado, texto em português e o teste mostra o efeito", async ({ page }) => {
  test.setTimeout(90_000);
  const c = await criarLouvorDeTeste(2);
  const [ana] = c.pessoas;
  await darAptidoes(c.admin, ana.id, [c.funcaoId("Áudio")]);
  const datas = domingosDoProximoMes(1).slice(0, 3);
  await criarConsultaDeTeste(c.admin, c.ministerioId, "Escala do teste", datas, { [ana.id]: "DDD" });
  await entrarCom(page, "lider@teste.local");
  await abrirNovaRegra(page, c.ministerioId);

  await page.getByRole("link", { name: "Criar uma regra deste tipo: Limite de participações por função" }).click();
  await expect(page.getByRole("heading", { name: /Nova regra: Limite de participações por função/ })).toBeVisible();
  // O formulário sugere uma função que ainda não tem limite (a do Vocal 3 já tem)
  await page.getByLabel("Função", { exact: true }).selectOption("Áudio");
  await page.getByLabel("Máximo de participações por mês").fill("1");
  await page.getByLabel(/Explique, se quiser/).fill("Só um culto por mês no Áudio.");
  await page.getByRole("button", { name: "Criar regra" }).click();

  await expect(page.getByRole("heading", { name: "Regras do Louvor", level: 1 })).toBeVisible();
  await expect(page.getByText("1 regra alterada")).toBeVisible();
  await expect(page.getByText(/Quem tem Áudio como função é escalada no máximo uma vez por mês/)).toBeVisible();
  await expect(page.getByText("Só um culto por mês no Áudio.")).toBeVisible();
  const { data: v } = await c.admin.from("versoes_regras").select("id").eq("ministerio_id", c.ministerioId).is("numero", null).single();
  const { data: regras } = await c.admin.from("regras_ministerio").select("codigo").eq("versao_id", v!.id).like("codigo", "limite_funcao_%");
  expect(regras!.map((r) => r.codigo)).toEqual(["limite_funcao_1"]);

  // Testar: a única pessoa de Áudio passa de 3 participações (vigente) para 1 (edição)
  await page.getByRole("link", { name: "Testar as regras" }).click();
  await page.getByRole("link", { name: /Escala do teste/ }).click();
  await expect(page.getByRole("checkbox").first()).toBeVisible();
  for (const caixa of await page.getByRole("checkbox").all()) await caixa.check();
  await page.getByRole("button", { name: "Testar as regras" }).click();
  await expect(page.getByText(/de 3 para 1/)).toBeVisible();
});

test("campo obrigatório vazio e função que já tem limite são recusados, em português", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await abrirNovaRegra(page, c.ministerioId);
  await page.getByRole("link", { name: "Criar uma regra deste tipo: Limite de participações por função" }).click();

  await page.getByLabel("Máximo de participações por mês").fill("");
  await page.getByRole("button", { name: "Criar regra" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toContainText("informe um número de 0 a 10");

  await page.getByLabel("Máximo de participações por mês").fill("2");
  await page.getByLabel("Função", { exact: true }).selectOption("Vocal 3"); // já tem limite (a regra padrão do Vocal 3)
  await page.getByRole("button", { name: "Criar regra" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toContainText("já existe um limite de participações para a função “Vocal 3”");
});

test("tipo que já tem regra ou desconhecido, por endereço direto, não abre o formulário", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await abrirNovaRegra(page, c.ministerioId);
  const base = `/ministerios/${c.ministerioId}/louvor/regras/nova`;
  expect((await page.goto(`${base}?tipo=afinidade_familiar`))?.status()).toBe(404); // já existe: edite a existente
  expect((await page.goto(`${base}?tipo=agenda`))?.status()).toBe(404); // tipo desconhecido
});
