// Feature 020, quem vê o quê: o participante comum não encontra os relatórios (nem pelo endereço direto); o líder só vê o ministério que lidera, por tela e pelas rotas do
// servidor; o administrador vê tudo. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { abrirMenuDaPessoa } from "./ajuda/navegacao";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

const consulta = (escopo: string) => `escopo=${escopo}&periodo=este-mes`;

test("participante comum: nenhum relatório, nem pelo endereço", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await abrirMenuDaPessoa(page);
  await expect(page.getByRole("link", { name: "Relatórios" })).toHaveCount(0);

  await page.goto("/relatorios");
  await expect(page.getByText(/could not be found|não foi encontrada/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Relatórios" })).toHaveCount(0);

  for (const rota of [`/relatorios/dados?${consulta(m.ministerios.X.id)}&bloco=resumo`, `/relatorios/planilha?${consulta(m.ministerios.X.id)}`]) {
    expect((await page.request.get(rota)).status(), rota).toBe(404);
  }
  await page.goto(`/relatorios/imprimir?${consulta(m.ministerios.X.id)}`);
  await expect(page.getByText(/could not be found|não foi encontrada/i)).toBeVisible();
});

test("líder de X: vê X, não vê Y nem a visão geral, por tela e pelo servidor", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/relatorios");
  await expect(page.getByRole("heading", { name: "Relatórios" })).toBeVisible();
  const escopo = page.getByLabel("Ministério");
  await expect(escopo.locator("option")).toHaveText([m.ministerios.X.nome]);

  expect((await page.request.get(`/relatorios/dados?${consulta(m.ministerios.X.id)}&bloco=resumo`)).status()).toBe(200);
  for (const alvo of [m.ministerios.Y.id, m.ministerios.Z.id, "todos"]) {
    expect((await page.request.get(`/relatorios/dados?${consulta(alvo)}&bloco=resumo`)).status(), alvo).toBe(404);
    // "todos" não tem detalhes (a visão geral vem no resumo): a rota devolve listas vazias, sem dado nenhum.
    if (alvo !== "todos") expect((await page.request.get(`/relatorios/dados?${consulta(alvo)}&bloco=detalhes`)).status(), alvo).toBe(404);
    expect((await page.request.get(`/relatorios/planilha?${consulta(alvo)}`)).status(), alvo).toBe(404);
  }
});

test("líder de dois ministérios escolhe entre eles; o administrador também vê 'Todos os ministérios'", async ({ page }) => {
  await entrarCom(page, m.atores.LXY.email);
  await page.goto("/relatorios");
  await expect(page.getByLabel("Ministério").locator("option")).toHaveText([m.ministerios.X.nome, m.ministerios.Y.nome].sort((a, b) => a.localeCompare(b, "pt-BR")));

  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/relatorios");
  const opcoes = await page.getByLabel("Ministério").locator("option").allTextContents();
  expect(opcoes[0]).toBe("Todos os ministérios");
  expect(opcoes).toContain(m.ministerios.X.nome);
  expect(opcoes).not.toContain(m.ministerios.Z.nome);
});

test("ex-líder perde o acesso na hora (a escolha lembrada no aparelho é ignorada)", async ({ page }) => {
  await entrarCom(page, m.atores.LY.email);
  await page.goto("/relatorios");
  await expect(page.getByLabel("Ministério").locator("option")).toHaveText([m.ministerios.Y.nome]);
  await page.evaluate(() => localStorage.setItem("imbutanta:relatorios:escolha", JSON.stringify({ escopo: "ministerio-que-nao-existe", periodo: "este-mes", de: "", ate: "" })));
  await page.reload();
  await expect(page.getByLabel("Ministério")).toHaveValue(m.ministerios.Y.id);

  const { clienteAdmin } = await import("./ajuda/admin");
  await clienteAdmin().from("participacoes_ministerio").update({ papel: "participante" }).eq("ministerio_id", m.ministerios.Y.id).eq("perfil_id", m.atores.LY.id);
  await page.goto("/relatorios");
  await expect(page.getByText(/could not be found|não foi encontrada/i)).toBeVisible();
});
