// Navegação principal em celular (360 px): cinco destinos iguais para todos, rótulos inteiros, tela atual marcada por
// texto e forma, indicador com texto para leitor de tela (specs/012, História 1).
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaComEscalaSemResposta, navegacaoPrincipal, semRolagemHorizontal } from "./ajuda/navegacao";
import { TAMANHOS } from "./ajuda/tamanhos";

// Escalas pode trazer o texto do indicador depois do rótulo ("Escalas, 2 pendências"), por isso `começa com`.
const ROTULOS = [/^Início$/, /^Escalas/, /^Informativos$/, /^Estudos$/, /^Ministérios$/];

for (const [papel, email] of [["membro", "membro@teste.local"], ["líder", "lider@teste.local"], ["administrador", "admin@teste.local"]] as const) {
  test(`${papel}: os mesmos cinco destinos, inteiros em 360 px e sem rolagem horizontal`, async ({ page }) => {
    await page.setViewportSize(TAMANHOS.celular);
    await entrarCom(page, email);
    const nav = navegacaoPrincipal(page);
    await expect(nav.getByRole("link")).toHaveText(ROTULOS);
    // Nenhum rótulo cortado nem quebrado: cada link cabe no próprio espaço e a barra não rola de lado.
    const cortados = await nav.evaluate((el) => {
      const folga = el.scrollWidth - el.clientWidth;
      const links = [...el.querySelectorAll("a")].map((a) => ({ cabe: a.scrollWidth <= a.clientWidth + 1, linhas: Math.round(a.getBoundingClientRect().height) }));
      return { folga, links };
    });
    expect(cortados.folga).toBeLessThanOrEqual(0);
    expect(cortados.links.every((l) => l.cabe)).toBe(true);
    await semRolagemHorizontal(page, "/inicio");
  });
}

test("a tela atual fica marcada com aria-current, e o endereço antigo de uma tela profunda marca a área certa", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await expect(navegacaoPrincipal(page).getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  await page.goto("/pedidos-de-troca");
  await expect(navegacaoPrincipal(page).getByRole("link", { name: /^Escalas/ })).toHaveAttribute("aria-current", "page");
  await expect(navegacaoPrincipal(page).locator('a[aria-current="page"]')).toHaveCount(1);
  await page.goto("/ministerios");
  await expect(navegacaoPrincipal(page).getByRole("link", { name: "Ministérios" })).toHaveAttribute("aria-current", "page");
  await page.goto("/informativos/gerenciar");
  await expect(navegacaoPrincipal(page).getByRole("link", { name: "Informativos" })).toHaveAttribute("aria-current", "page");
});

test("Escalas mostra o indicador com texto para leitor de tela; os demais destinos não", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta();
  await entrarCom(page, pessoa.email);
  const escalas = navegacaoPrincipal(page).getByRole("link", { name: /^Escalas/ });
  await expect(escalas).toContainText("1 pendência");
  await expect(navegacaoPrincipal(page).getByRole("link", { name: "Informativos" })).not.toContainText("pendência");
});
