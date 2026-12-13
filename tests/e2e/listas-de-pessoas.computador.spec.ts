// 022: listas de pessoas no computador (1280 e 1920 px): tabela com cabeçalho fixo, sem faixas vazias nem rolagem da página, com as
// mesmas ações e os mesmos nomes acessíveis de antes; e nada a mais para quem só participa.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarMinisterioGrande, type MinisterioGrande } from "./ajuda/ministerio-grande";
import { entrarCom } from "./ajuda/login";

let grande: MinisterioGrande;

test.beforeAll(async () => {
  grande = await criarMinisterioGrande(60);
});

async function semRolagemLateral(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

for (const largura of [1280, 1920]) {
  test(`participantes em tabela a ${largura} px: cabeçalho fixo, ações em linha, sem faixas vazias`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await entrarCom(page, "lider@teste.local");
    await page.goto(`/ministerios/${grande.id}/equipe`);
    const tabela = page.getByRole("table", { name: "Equipe" });
    await expect(tabela).toBeVisible();
    await expect(tabela.getByRole("columnheader", { name: "Nome" })).toBeVisible();
    await expect(tabela.getByRole("columnheader", { name: "Papel" })).toBeVisible();
    await expect(tabela.getByRole("columnheader", { name: "Ações" })).toBeVisible();
    await expect(tabela.getByRole("row")).toHaveCount(21); // cabeçalho + 20 pessoas
    // 027: na Equipe a tabela tem um "Gerenciar" por pessoa (nome acessível "Ações de …") que abre o painel; promover e remover ficam lá.
    const pessoa = grande.pessoas[3].nome;
    await expect(tabela.getByRole("button", { name: /^Ações de/ })).toHaveCount(20);
    await expect(tabela.getByRole("button", { name: `Ações de ${pessoa}` })).toBeVisible();
    await expect(tabela.getByRole("button", { name: `Promover ${pessoa} a líder` })).toHaveCount(0);

    // A tabela usa a largura: ocupa o contêiner da página, sem estourar.
    const caixa = (await page.getByRole("region", { name: "Equipe", exact: true }).boundingBox())!;
    expect(caixa.width).toBeGreaterThan(largura * 0.55);
    await semRolagemLateral(page);

    // Cabeçalho fixo: ao rolar dentro da tabela, o cabeçalho continua no topo da região.
    await page.getByRole("region", { name: "Equipe", exact: true }).evaluate((el) => el.scrollTo(0, 400));
    const topoRegiao = (await page.getByRole("region", { name: "Equipe", exact: true }).boundingBox())!.y;
    const topoCabecalho = (await tabela.getByRole("columnheader", { name: "Nome" }).boundingBox())!.y;
    expect(Math.abs(topoCabecalho - topoRegiao)).toBeLessThan(8);
  });
}

test("busca, filtro e 'Mostrar mais' na tabela; passa no axe", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}/equipe`);
  const tabela = page.getByRole("table", { name: "Equipe" });
  await page.getByLabel("Buscar na equipe").fill(grande.pessoas[58].nome);
  await expect(tabela.getByRole("row")).toHaveCount(2);
  await page.getByLabel("Buscar na equipe").fill("");
  await page.getByRole("button", { name: "Líderes", exact: true }).click();
  await expect(tabela.getByRole("row")).toHaveCount(4);
  await page.getByRole("button", { name: "Todos", exact: true }).click();
  await page.getByRole("button", { name: "Mostrar mais pessoas" }).click();
  await expect(tabela.getByRole("row")).toHaveCount(41);
  const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
});

test("percurso por teclado: busca, filtro e ações recebem foco visível", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}/equipe`);
  await page.getByLabel("Buscar na equipe").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Todos", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Líderes", exact: true })).toBeFocused();
  await page.keyboard.press("Tab"); // tabela (região rolável) e depois as ações da primeira linha
  const foco = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const estilo = getComputedStyle(el);
    return { visivel: estilo.outlineStyle !== "none" || el.matches(":focus-visible") };
  });
  expect(foco.visivel).toBe(true);
});

test("participante comum: tabela sem coluna de ações nem contato", async ({ page }) => {
  const { data } = await clienteAdmin().from("perfis").select("email").eq("id", grande.pessoas[30].id).single();
  await entrarCom(page, data!.email);
  await page.goto(`/ministerios/${grande.id}/equipe`);
  const tabela = page.getByRole("table", { name: "Equipe" });
  await expect(tabela).toBeVisible();
  await expect(tabela.getByRole("columnheader", { name: "Ações" })).toHaveCount(0);
  await expect(tabela.getByRole("columnheader", { name: "Contato" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Promover|Rebaixar|Remover/ })).toHaveCount(0);
});

test("Usuários em tabela (administrador) tem as ações de hoje", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  const tabela = page.getByRole("table", { name: "Aprovados" });
  await expect(tabela).toBeVisible();
  const nome = "Marta Membro"; // conta do seed (o banco de teste acumula mais de 1000 contas)
  await page.getByRole("region", { name: /^Aprovados/ }).getByRole("searchbox", { name: "Buscar pessoa por nome" }).fill(nome);
  await expect(tabela.getByLabel(`Papel de ${nome}`, { exact: true })).toBeVisible();
  await expect(tabela.getByRole("button", { name: `Alterar papel de ${nome}` })).toBeVisible();
  await expect(tabela.getByRole("button", { name: `Remover acesso de ${nome}` })).toBeVisible();
  await semRolagemLateral(page);
});
