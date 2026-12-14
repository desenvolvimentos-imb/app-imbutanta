// 028 (história 6, RF-013 e RF-014): a folha de ações da pessoa abre sempre centralizada, com margens iguais, o conteúdo segue o mesmo
// recuo do título e as seções são uma sanfona (abrir uma fecha a outra), com "Aptidões" aberta ao entrar. Equipe de um ministério de teste.
import { expect, test, type Locator } from "@playwright/test";
import { abrirFolhaDe, medirMargens } from "./ajuda/listas";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { entrarCom } from "./ajuda/login";
import { TAMANHOS } from "./ajuda/tamanhos";

const TOLERANCIA = 1;

/** Os títulos das seções abertas no painel. */
const abertas = (painel: Locator) => painel.locator("details[open] > summary").allTextContents().then((t) => t.map((x) => x.trim()));

async function equipeDeTeste(page: import("@playwright/test").Page) {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  return { c, nome: c.pessoas[0].nome, endereco: `/ministerios/${c.ministerioId}/equipe` };
}

test("a folha abre centralizada, com margens iguais, a 360, 768 e 1280 px", async ({ page }) => {
  const { nome, endereco } = await equipeDeTeste(page);
  for (const largura of [TAMANHOS.celular.width, TAMANHOS.tablet.width, TAMANHOS.computador.width]) {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto(endereco);
    await abrirFolhaDe(page, nome);
    const m = await medirMargens(page, nome);
    expect(Math.abs(m.esquerda - m.direita), `esquerda x direita a ${largura} px (${m.esquerda} x ${m.direita})`).toBeLessThanOrEqual(TOLERANCIA);
    expect(Math.abs(m.topo - m.base), `topo x base a ${largura} px (${m.topo} x ${m.base})`).toBeLessThanOrEqual(TOLERANCIA);
    expect(m.esquerda, `a folha não encosta na borda a ${largura} px`).toBeGreaterThanOrEqual(15);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  }
});

test("o conteúdo segue o mesmo recuo do título", async ({ page }) => {
  const { nome, endereco } = await equipeDeTeste(page);
  await page.goto(endereco);
  const painel = await abrirFolhaDe(page, nome);
  const lados = await painel.evaluate((el) => {
    const caixa = (e: Element | null) => e!.getBoundingClientRect();
    const abertaDentro = el.querySelector("details[open] > div");
    return {
      titulo: caixa(el.querySelector("p")).left,
      resumo: caixa(el.querySelector("summary")).left,
      conteudo: caixa(abertaDentro).left,
    };
  });
  expect(Math.abs(lados.resumo - lados.titulo), "o título da seção alinha com o título da folha").toBeLessThanOrEqual(TOLERANCIA);
  expect(Math.abs(lados.conteudo - lados.titulo), "o conteúdo da seção alinha com o título da folha").toBeLessThanOrEqual(TOLERANCIA);
});

test("sanfona: 'Aptidões' abre aberta; abrir uma seção fecha a que estava aberta", async ({ page }) => {
  const { nome, endereco } = await equipeDeTeste(page);
  await page.goto(endereco);
  const painel = await abrirFolhaDe(page, nome);
  expect(await abertas(painel)).toEqual(["Aptidões"]);

  await painel.getByText("Papel e contato", { exact: true }).click();
  expect(await abertas(painel)).toEqual(["Papel e contato"]);
  await expect(painel.getByRole("button", { name: `Promover ${nome} a líder` })).toBeVisible();

  await painel.getByText("Remover do ministério", { exact: true }).click();
  expect(await abertas(painel)).toEqual(["Remover do ministério"]);
  await expect(painel.getByRole("button", { name: `Promover ${nome} a líder` })).toBeHidden();
  await expect(painel.getByRole("button", { name: `Remover ${nome}` })).toBeVisible();

  // Tocar na seção aberta a fecha: nenhuma fica aberta (a sanfona não obriga a ter uma).
  await painel.getByText("Remover do ministério", { exact: true }).click();
  expect(await abertas(painel)).toEqual([]);

  // Fechar e abrir de novo a folha traz "Aptidões" aberta outra vez.
  await page.keyboard.press("Escape");
  const outra = await abrirFolhaDe(page, nome);
  expect(await abertas(outra)).toEqual(["Aptidões"]);
});
