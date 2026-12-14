// 027 (história 4): a Equipe reúne as pessoas do ministério; quem gere resolve tudo no painel da pessoa (aptidões, papel, grupo
// familiar, dependências, exceções), e participante comum só lê. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { opcaoAtual } from "./ajuda/filtro";
import { clienteAdmin } from "./ajuda/admin";
import { criarPessoa, ID_LUCAS } from "./ajuda/disponibilidade";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { acoesDe, linhaDe } from "./ajuda/listas";
import { entrarCom } from "./ajuda/login";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed)

test("líder marca aptidões no painel e as etiquetas da linha mudam", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  const [a] = c.pessoas;
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);

  await expect(linhaDe(page, a.nome)).toContainText("Sem aptidões");
  const painel = await acoesDe(page, a.nome);
  await painel.getByLabel("Vocal", { exact: true }).selectOption("principal");
  await painel.getByLabel("Violão", { exact: true }).selectOption("secundaria");
  await painel.getByRole("button", { name: `Salvar aptidões de ${a.nome}` }).click();
  // A folha fecha quando a lista muda; a linha passa a mostrar as aptidões (principais primeiro)
  await expect(linhaDe(page, a.nome)).toContainText("Vocal");
  await expect(linhaDe(page, a.nome)).toContainText("Violão");
  await expect(linhaDe(page, a.nome)).not.toContainText("Sem aptidões");
});

test("painel do Louvor: selo de sexo, grupo familiar e dependência da pessoa; promover a líder", async ({ page }) => {
  const c = await criarLouvorDeTeste(3);
  const [a, b, d] = c.pessoas;
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);

  let painel = await acoesDe(page, a.nome);
  await expect(painel.getByText("Sexo não informado")).toBeVisible();

  // Grupo familiar: a própria pessoa já vem marcada; marca a segunda
  await painel.getByText("Grupo familiar", { exact: true }).click();
  await painel.getByLabel("Nome do grupo").fill("Família Painel");
  await painel.getByLabel(b.nome).check();
  await painel.getByRole("button", { name: "Criar grupo com esta pessoa" }).click();
  // O painel continua aberto e já mostra o grupo criado
  await expect(painel.getByText("Grupo criado.")).toBeVisible();
  await expect(painel.getByText(/Família Painel/).first()).toBeVisible();
  await page.keyboard.press("Escape");

  // Dependência: d só é escalada com b
  painel = await acoesDe(page, d.nome);
  await painel.getByText("Dependências", { exact: true }).click();
  await painel.getByLabel(/Só é escalada\(o\) quando esta pessoa/).selectOption(b.id);
  await painel.getByRole("button", { name: "Cadastrar dependência" }).click();
  await expect(painel.getByText("Dependência cadastrada.")).toBeVisible();
  await expect(painel.getByText("só é escalada(o) com")).toBeVisible();
  await page.keyboard.press("Escape");

  // Promover a líder (aparece na linha)
  painel = await acoesDe(page, b.nome);
  await painel.getByText("Papel e contato", { exact: true }).click();
  await painel.getByRole("button", { name: `Promover ${b.nome} a líder` }).click();
  await expect(linhaDe(page, b.nome)).toContainText("Líder");
});

test("o aviso de sexo não informado leva à lista filtrada", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await c.admin.from("aptidoes").insert({ funcao_id: c.funcaoId("Vocal"), perfil_id: c.pessoas[0].id, tipo: "principal" });
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);
  await expect(page.getByText(/1 participante com aptidão vocal ou de ministro está sem sexo informado/)).toBeVisible();
  await page.goto(`/ministerios/${c.ministerioId}/equipe?filtro=sem-sexo`);
  expect(await opcaoAtual(page, "Filtrar por papel")).toBe("Sem sexo informado");
  await expect(linhaDe(page, c.pessoas[0].nome)).toBeVisible();
  await expect(linhaDe(page, c.pessoas[1].nome)).toHaveCount(0);
});

test("ministério sem geração: painel sem os campos do Louvor; participante só lê", async ({ page }) => {
  const admin = clienteAdmin();
  const { data: m } = await admin.from("ministerios").insert({ nome: `Teste Equipe ${Date.now()}`, descricao: "" }).select("id").single();
  const pessoa = await criarPessoa("Apta", `${Date.now()}`);
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: m!.id, perfil_id: ID_LUCAS, papel: "lider" },
    { ministerio_id: m!.id, perfil_id: pessoa.id, papel: "participante" },
    { ministerio_id: m!.id, perfil_id: ID_MARTA, papel: "participante" },
  ]);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${m!.id}/equipe`);
  const painel = await acoesDe(page, pessoa.nome);
  await expect(painel.getByText("Aptidões", { exact: true })).toBeVisible();
  await expect(painel.getByText("Grupo familiar", { exact: true })).toHaveCount(0);
  await expect(painel.getByText("Sexo não informado")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Adicionar pessoa" })).toBeVisible();

  await page.context().clearCookies();
  await entrarCom(page, "membro@teste.local");
  await page.goto(`/ministerios/${m!.id}/equipe`);
  await expect(linhaDe(page, pessoa.nome)).toBeVisible();
  await expect(page.getByRole("button", { name: `Ações de ${pessoa.nome}` })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Adicionar pessoa" })).toHaveCount(0);
  await expect(page.getByText(/pedido de entrada|pedidos de entrada/)).toHaveCount(0);
});
