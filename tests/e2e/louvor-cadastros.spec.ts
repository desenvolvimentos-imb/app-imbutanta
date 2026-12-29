// T022 (História 1 da 005), reorganizado na 027: os cadastros do Louvor (grupo familiar, dependência, exceção de acúmulo e o selo de
// sexo) ficam no painel da pessoa, na Equipe; participante comum não vê nada disso. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste, darAptidoes } from "./ajuda/louvor";
import { acoesDe, visivel } from "./ajuda/listas";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed)

test("líder cadastra grupo, dependência e exceção de acúmulo pelo painel, com os erros claros", async ({ page }) => {
  const c = await criarLouvorDeTeste(4);
  const [a, b, d, e] = c.pessoas;
  await darAptidoes(c.admin, a.id, [c.funcaoId("Ministro de Louvor"), c.funcaoId("Guitarra")]);

  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);

  // ===== Selo de sexo: só informa se foi preenchido, pela PRÓPRIA pessoa (013); nunca há campo para editar =====
  let painel = await acoesDe(page, a.nome);
  await expect(painel.getByText("Sexo não informado")).toBeVisible();
  await expect(painel.locator("select[name^='sexo-']")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await c.admin.from("dados_pessoais").upsert({ perfil_id: a.id, sexo: "feminino" });
  await page.reload();
  painel = await acoesDe(page, a.nome);
  await expect(painel.getByText("Sexo informado")).toBeVisible();
  await page.keyboard.press("Escape");

  // ===== Grupo familiar de A com B =====
  painel = await acoesDe(page, a.nome);
  await painel.getByText("Grupo familiar", { exact: true }).click();
  await painel.getByLabel("Nome do grupo").fill("Família Teste");
  await painel.getByLabel(b.nome).check();
  await painel.getByRole("button", { name: "Criar grupo com esta pessoa" }).click();
  await expect(painel.getByText("Grupo criado.")).toBeVisible();
  await page.keyboard.press("Escape");

  // D tenta entrar em outro grupo com A: erro com o nome do grupo onde A já está
  painel = await acoesDe(page, d.nome);
  await painel.getByText("Grupo familiar", { exact: true }).click();
  await painel.getByLabel("Nome do grupo").fill("Outro Grupo");
  await painel.getByLabel(a.nome).check();
  await painel.getByRole("button", { name: "Criar grupo com esta pessoa" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Família Teste" })).toBeVisible();
  await page.keyboard.press("Escape");

  // ===== Dependência de D com E; a mútua é recusada =====
  painel = await acoesDe(page, d.nome);
  await painel.getByText("Dependências", { exact: true }).click();
  await painel.getByLabel(/Só é escalada\(o\) quando esta pessoa/).selectOption(e.id);
  await painel.getByRole("button", { name: "Cadastrar dependência" }).click();
  await expect(painel.getByText("Dependência cadastrada.")).toBeVisible();
  await page.keyboard.press("Escape");
  painel = await acoesDe(page, e.nome);
  await painel.getByText("Dependências", { exact: true }).click();
  await painel.getByLabel(/Só é escalada\(o\) quando esta pessoa/).selectOption(d.id);
  await painel.getByRole("button", { name: "Cadastrar dependência" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "já depende desta" })).toBeVisible();
  await page.keyboard.press("Escape");

  // ===== Exceção de acúmulo de A (só funções em que ela é apta) =====
  painel = await acoesDe(page, a.nome);
  await painel.getByText("Exceções de acúmulo", { exact: true }).click();
  await painel.getByLabel("Primeira função").selectOption({ label: "Ministro de Louvor" });
  await painel.getByLabel("Segunda função").selectOption({ label: "Guitarra" });
  await painel.getByRole("button", { name: "Cadastrar exceção" }).click();
  await expect(painel.getByText("Exceção de acúmulo cadastrada.")).toBeVisible();
  await expect(painel.getByText(/Pode ser .* e .* no mesmo culto/)).toBeVisible();
  await page.keyboard.press("Escape");

  // Os mesmos cadastros aparecem em frases, nos Ajustes
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  await expect(page.getByText(/pode fazer .* e .* no mesmo culto/)).toBeVisible();
  await expect(page.getByText(`${d.nome} só serve quando ${e.nome} servir`)).toBeVisible();
  await expect(page.getByText(/^Família: /)).toBeVisible();
});

test("participante comum não vê sexo nem os cadastros do Louvor", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await c.admin.from("dados_pessoais").upsert({ perfil_id: c.pessoas[0].id, sexo: "feminino" });
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_MARTA, papel: "participante" });

  await entrarCom(page, "membro@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);
  // A lista mostra os nomes, mas nenhum sexo nem painel
  await expect(visivel(page.getByText(c.pessoas[0].nome))).toBeVisible();
  await expect(page.getByText(/feminino|masculino|sexo informado/i)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Ações de/ })).toHaveCount(0);
  // Os endereços de gestão: "não encontrado" (o antigo /louvor leva à raiz, que o participante pode ver)
  expect((await page.goto(`/ministerios/${c.ministerioId}/ajustes`))?.status()).toBe(404);
  expect((await page.goto(`/ministerios/${c.ministerioId}/resultado`))?.status()).toBe(404);
});
