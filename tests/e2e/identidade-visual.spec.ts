// 021 (CS-001, CS-002): a nova identidade visual não pode custar o uso no celular. Cada tela principal, em 360 px, com a conta
// de teste do papel certo: nenhuma rolagem horizontal da página e nenhuma violação de acessibilidade (WCAG A/AA, axe).
// Só contas e dados fictícios do seed local. As verificações de contraste das cores em si estão em tests/unit/tokens-contraste.test.ts.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { abrirMenuDaPessoa, semRolagemHorizontal } from "./ajuda/navegacao";
import { TAMANHOS } from "./ajuda/tamanhos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const LOUVOR = "22222222-2222-2222-2222-222222222201";

async function conferir(page: Page, rota: string) {
  await page.goto(rota);
  await expect(page.locator("main").first()).toBeVisible();
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${rota} (360 px)`).toEqual([]);
  await semRolagemHorizontal(page, `${rota} em 360 px`);
}

test.use({ viewport: TAMANHOS.celular });
test.describe.configure({ timeout: 180_000 });

test("telas públicas", async ({ page }) => {
  for (const rota of ["/entrar", "/cadastrar", "/recuperar-senha", "/termos", "/privacidade", "/informativos-publicos"]) await conferir(page, rota);
});

test("cadastro: o passo 2 também passa no axe e não rola de lado", async ({ page }) => {
  await page.goto("/cadastrar");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByText("Passo 2 de 2")).toBeVisible();
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  await semRolagemHorizontal(page, "/cadastrar passo 2");
});

test("membro: início, escalas, disponibilidade, informativos, estudos, ministérios, notificações e conta", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  for (const rota of [
    "/inicio", "/minhas-escalas", "/pedidos-de-troca", "/disponibilidade",
    "/informativos", "/informativos/arquivados",
    "/estudos", "/estudos/trilhas", "/estudos/meu-progresso", "/estudos/arquivados",
    "/meus-ministerios", "/ministerios", "/notificacoes", "/conta", "/conta/notificacoes", "/meus-dados",
  ]) await conferir(page, rota);
});

test("o menu da pessoa aberto (folha de baixo) passa no axe e não rola de lado", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/inicio");
  await abrirMenuDaPessoa(page);
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  await semRolagemHorizontal(page, "menu da pessoa aberto");
});

test("líder: central do ministério, gestão de escalas, informativos e estudos, aprovações", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const rota of [
    "/inicio", "/aprovacoes", `/ministerios/${LOUVOR}`, `/ministerios/${LOUVOR}/escalas`, `/ministerios/${LOUVOR}/escalas/nova`,
    `/ministerios/${LOUVOR}/disponibilidade`, `/ministerios/${LOUVOR}/disponibilidade/nova`, `/ministerios/${LOUVOR}/funcoes`, `/ministerios/${LOUVOR}/louvor`,
    "/informativos", "/informativos/gerenciar", "/informativos/gerenciar/novo",
    "/estudos", "/estudos/gerenciar", "/estudos/gerenciar/novo", "/estudos/trilhas/gerenciar",
  ]) await conferir(page, rota);
});

test("administrador: usuários, relatórios e novo ministério", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  for (const rota of ["/inicio", "/usuarios", "/relatorios", "/ministerios/novo", "/aprovacoes"]) await conferir(page, rota);
});

test("telas de situação da conta", async ({ page }) => {
  await entrarCom(page, "pendente@teste.local");
  await conferir(page, "/completar-cadastro");
  await page.context().clearCookies();
  await entrarCom(page, "recusado@teste.local");
  await conferir(page, "/cadastro-recusado");
});
