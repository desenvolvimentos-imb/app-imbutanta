// 028 (US12, RF-031): no tema escuro, todo texto e controle mantém o contraste mínimo do claro. Roda o axe (regra `color-contrast`)
// nas telas principais, no celular e no computador, com `escuro` guardado. Se algo falhar, corrige-se NO TOKEN (globals.css), não na tela.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal } from "./ajuda/navegacao";
import { TAMANHOS } from "./ajuda/tamanhos";

const LOUVOR = "22222222-2222-2222-2222-222222222201";

async function conferir(page: Page, rota: string, tamanho: string) {
  await page.goto(rota);
  await expect(page.locator("main").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-tema"))).toBe("escuro");
  const r = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")} (${v.nodes.length})`), `contraste em ${rota} (${tamanho}, escuro)`).toEqual([]);
  await semRolagemHorizontal(page, `${rota} (${tamanho}, escuro)`);
}

for (const [nome, viewport] of [["celular", TAMANHOS.celular], ["computador", TAMANHOS.computador]] as const) {
  test.describe(nome, () => {
    test.use({ viewport });
    test.describe.configure({ timeout: 240_000 });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("im-butanta:tema", "escuro"));
    });

    test("telas públicas", async ({ page }) => {
      for (const rota of ["/entrar", "/cadastrar", "/recuperar-senha", "/privacidade"]) await conferir(page, rota, nome);
    });

    test("membro: início, agenda, avisos, estudos e conta", async ({ page }) => {
      await entrarCom(page, "membro@teste.local");
      for (const rota of ["/inicio", "/agenda", "/avisos", "/estudos", "/estudos/trilhas", "/notificacoes", "/conta"]) await conferir(page, rota, nome);
    });

    test("administrador: equipe, usuários e relatórios", async ({ page }) => {
      await entrarCom(page, "admin@teste.local");
      for (const rota of [`/ministerios/${LOUVOR}/equipe`, "/usuarios", "/relatorios", "/estudos/gerenciar", "/agenda/gerenciar"]) await conferir(page, rota, nome);
    });
  });
}
