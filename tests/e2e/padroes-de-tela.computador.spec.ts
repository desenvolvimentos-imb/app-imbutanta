// Padrões de tela em computador (specs/012, História 6): listas de cartões em grade com mais de uma coluna em 1280 e 1920 px,
// formulário que não perde o que foi digitado ao redimensionar, e nenhuma rolagem horizontal. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarInformativoDireto, criarPessoa, limparInformativos, type Pessoa } from "./ajuda/informativos";
import { semRolagemHorizontal } from "./ajuda/navegacao";

const sufixo = `${Date.now()}`.slice(-8);
let leitor: Pessoa, gestor: Pessoa;

test.beforeAll(async () => {
  leitor = await criarPessoa("Leitor", sufixo);
  gestor = await criarPessoa("Gestor", sufixo, { administrador: true });
});

for (const largura of [1280, 1920]) {
  test(`${largura} px: a lista de informativos usa grade com mais de uma coluna`, async ({ page }) => {
    await limparInformativos();
    for (const n of ["A", "B", "C", "D"]) await criarInformativoDireto({ ministerioId: null, titulo: `Cartão ${n} ${sufixo}` });
    await page.setViewportSize({ width: largura, height: 900 });
    await entrarCom(page, leitor.email);
    await page.goto("/informativos");
    const itens = page.getByRole("link", { name: new RegExp(`Cartão [A-D] ${sufixo}`) });
    await expect(itens).toHaveCount(4);
    const topos = await itens.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(topos).size, "os cartões ocupam menos linhas que itens (mais de uma coluna)").toBeLessThan(4);
    await semRolagemHorizontal(page, `/informativos em ${largura} px`);
  });
}

test("redimensionar 1280 → 360 → 1280 não apaga o que foi digitado no formulário", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await entrarCom(page, gestor.email);
  await page.goto("/informativos/gerenciar/novo");
  const titulo = page.getByLabel("Título");
  await titulo.fill(`Texto digitado ${sufixo}`);
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(titulo).toHaveValue(`Texto digitado ${sufixo}`);
  await semRolagemHorizontal(page, "formulário em 360 px");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(titulo).toHaveValue(`Texto digitado ${sufixo}`);
  await semRolagemHorizontal(page, "formulário em 1280 px");
});
