// 021 (CS-001, CS-002): as telas principais em 1280 px e em 1920 px, com a coluna lateral no lugar da barra inferior: nenhuma
// rolagem horizontal da página e nenhuma violação de acessibilidade (axe). Só contas e dados fictícios do seed local.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { navegacaoPrincipal, semRolagemHorizontal } from "./ajuda/navegacao";
import { TAMANHOS } from "./ajuda/tamanhos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const LOUVOR = "22222222-2222-2222-2222-222222222201";

async function conferir(page: Page, rota: string, largura: number) {
  await page.goto(rota);
  await expect(page.locator("main").first()).toBeVisible();
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${rota} (${largura} px)`).toEqual([]);
  await semRolagemHorizontal(page, `${rota} em ${largura} px`);
}

test.describe.configure({ timeout: 180_000 });

for (const [nome, tamanho] of [["1280 px", TAMANHOS.computador], ["1920 px", TAMANHOS.monitorGrande]] as const) {
  test.describe(nome, () => {
    test.use({ viewport: tamanho });

    test("entrada e páginas públicas", async ({ page }) => {
      for (const rota of ["/entrar", "/cadastrar", "/termos", "/informativos-publicos"]) await conferir(page, rota, tamanho.width);
    });

    test("membro: coluna lateral à esquerda, sem barra inferior, e as telas principais", async ({ page }) => {
      await entrarCom(page, "membro@teste.local");
      await page.goto("/inicio");
      const caixa = await navegacaoPrincipal(page).boundingBox();
      expect(caixa!.x, "a navegação fica na coluna da esquerda").toBeLessThan(10);
      expect(caixa!.width, "e é uma coluna, não uma barra").toBeLessThan(400);
      for (const rota of ["/inicio", "/minhas-escalas", "/disponibilidade", "/informativos", "/estudos", "/estudos/trilhas", "/meus-ministerios", "/notificacoes", "/conta"]) {
        await conferir(page, rota, tamanho.width);
      }
    });

    test("líder e administrador: central, formulários e tabelas de trabalho", async ({ page }) => {
      await entrarCom(page, "lider@teste.local");
      for (const rota of [`/ministerios/${LOUVOR}`, `/ministerios/${LOUVOR}/escalas/nova`, "/informativos/gerenciar/novo", "/estudos/gerenciar", "/aprovacoes"]) {
        await conferir(page, rota, tamanho.width);
      }
      await page.context().clearCookies();
      await entrarCom(page, "admin@teste.local");
      for (const rota of ["/usuarios", "/relatorios"]) await conferir(page, rota, tamanho.width);
    });
  });
}
