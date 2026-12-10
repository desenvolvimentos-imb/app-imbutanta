// T022 (História 1 da 005): o líder cadastra sexo, grupos familiares, dependências e exceções de
// acúmulo; participante comum não vê nada disso. Só pessoas fictícias.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste, darAptidoes, ID_LUCAS } from "./ajuda/louvor";
import { visivel } from "./ajuda/listas";

// O bloco "Novo grupo familiar" é um <details>: depois de salvar ele continua aberto, então só
// clicamos no título quando estiver fechado.
async function abrirNovoGrupo(page: Page) {
  const bloco = page.locator("details", { has: page.getByText("Novo grupo familiar", { exact: true }) }).last();
  if (!(await bloco.evaluate((el) => (el as HTMLDetailsElement).open))) await bloco.locator("summary").click();
}

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed)

test("líder cadastra grupo, dependência e exceção de acúmulo, com os erros claros", async ({ page }) => {
  const c = await criarLouvorDeTeste(4);
  const [a, b, d, e] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Ministro de Louvor"), c.funcaoId("Guitarra")]);

  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  // O atalho só aparece para gestor de ministério com regras
  await page.getByRole("link", { name: "Louvor: escalas automáticas" }).click();
  await expect(page.getByRole("heading", { name: "Escalas automáticas" })).toBeVisible();
  await page.getByRole("link", { name: /Cadastros de apoio/ }).click();
  await expect(page.getByText("Visível apenas a líderes e administradores.")).toBeVisible();

  // ===== Sexo: só leitura, informado pela PRÓPRIA pessoa (013) =====
  await expect(page.getByRole("button", { name: "Salvar sexos" })).toHaveCount(0);
  await expect(page.locator("select[name^='sexo-']")).toHaveCount(0);
  const secaoSexo = page.getByRole("region", { name: "Sexo dos participantes" });
  const itemA = secaoSexo.getByRole("listitem").filter({ hasText: a.nome });
  await expect(itemA.getByText("ainda não informado pela pessoa")).toBeVisible();
  await c.admin.from("dados_pessoais").upsert({ perfil_id: a.id, sexo: "feminino" });
  await page.reload();
  await expect(secaoSexo.getByRole("listitem").filter({ hasText: a.nome }).getByText("Feminino")).toBeVisible();
  await expect(page.getByText(/informado pela própria pessoa/)).toBeVisible();

  // ===== Grupo familiar =====
  await abrirNovoGrupo(page);
  await page.locator("#grupo-nome-novo").fill("Família Teste");
  await page.locator(`#grupo-novo-${a.id}`).check();
  await page.locator(`#grupo-novo-${b.id}`).check();
  await page.getByRole("button", { name: "Criar grupo" }).click();
  await expect(page.getByRole("heading", { name: "Família Teste" })).toBeVisible();
  // A mesma pessoa em outro grupo: erro com o nome do grupo onde ela já está
  await abrirNovoGrupo(page);
  await page.locator("#grupo-nome-novo").fill("Outro Grupo");
  await page.locator(`#grupo-novo-${a.id}`).check();
  await page.locator(`#grupo-novo-${d.id}`).check();
  await page.getByRole("button", { name: "Criar grupo" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Família Teste" })).toBeVisible();

  // ===== Dependência =====
  await page.locator("#dep-dependente").selectOption(d.id);
  await page.locator("#dep-requerida").selectOption(e.id);
  await page.getByRole("button", { name: "Cadastrar dependência" }).click();
  await expect(page.getByText("Dependência cadastrada.")).toBeVisible();
  await expect(page.getByText("só é escalada(o) com")).toBeVisible();
  // A dependência mútua é recusada
  await page.locator("#dep-dependente").selectOption(e.id);
  await page.locator("#dep-requerida").selectOption(d.id);
  await page.getByRole("button", { name: "Cadastrar dependência" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "já depende desta" })).toBeVisible();
  // A mesma pessoa nos dois campos é recusada
  await page.locator("#dep-dependente").selectOption(d.id);
  await page.locator("#dep-requerida").selectOption(d.id);
  await page.getByRole("button", { name: "Cadastrar dependência" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "duas pessoas diferentes" })).toBeVisible();

  // ===== Exceção de acúmulo (só funções em que a pessoa é apta) =====
  await page.locator("#exc-pessoa").selectOption(a.id);
  await page.locator("#exc-funcao_a").selectOption({ label: "Ministro de Louvor" });
  await page.locator("#exc-funcao_b").selectOption({ label: "Guitarra" });
  await page.getByRole("button", { name: "Cadastrar exceção" }).click();
  await expect(page.getByText("Exceção de acúmulo cadastrada.")).toBeVisible();
  await expect(page.getByText(/pode ser .* e .* no mesmo culto/)).toBeVisible();

  // Remover o grupo pede confirmação em duas etapas
  await page.getByRole("button", { name: "Remover o grupo Família Teste" }).click();
  await page.getByRole("button", { name: "Confirmar remoção do grupo Família Teste" }).click();
  await expect(page.getByRole("heading", { name: "Família Teste" })).toHaveCount(0);
});

test("participante comum não vê sexo nem as telas de apoio do Louvor", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await c.admin.from("dados_pessoais").upsert({ perfil_id: c.pessoas[0].id, sexo: "feminino" });
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_MARTA, papel: "participante" });

  await entrarCom(page, "membro@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  // A lista do ministério mostra os nomes, mas nenhum sexo, e não há atalho do Louvor
  await expect(visivel(page.getByText(c.pessoas[0].nome))).toBeVisible();
  await expect(page.getByText(/feminino|masculino/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Louvor: escalas automáticas" })).toHaveCount(0);
  // Acesso direto: "não encontrado"
  expect((await page.goto(`/ministerios/${c.ministerioId}/louvor`))?.status()).toBe(404);
  expect((await page.goto(`/ministerios/${c.ministerioId}/louvor/cadastros`))?.status()).toBe(404);
  // (o líder do seed continua sendo líder de outro ministério, não deste)
  expect(ID_LUCAS).toBeTruthy();
});
