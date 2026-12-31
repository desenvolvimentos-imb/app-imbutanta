// Verificação automática (axe, WCAG A/AA) das telas-chave em computador, com a coluna lateral, o menu da pessoa aberto, as
// abas, o painel de atenção, as centrais e as telas públicas (specs/012). O celular já é coberto por acessibilidade.spec.ts.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { abrirMenuDaPessoa, criarPessoaComEscalaSemResposta, semRolagemHorizontal } from "./ajuda/navegacao";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const LOUVOR = "22222222-2222-2222-2222-222222222201";

async function verificar(page: Page, descricao: string) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${descricao}`).toEqual([]);
  await semRolagemHorizontal(page, descricao);
}

test("membro: início, abas, estudos e menu da pessoa aberto", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Axe");
  await entrarCom(page, pessoa.email);
  for (const rota of ["/inicio", "/minhas-escalas", "/pedidos-de-troca", "/disponibilidade", "/avisos", "/estudos", "/meus-ministerios", "/ministerios", "/conta"]) {
    await page.goto(rota);
    await verificar(page, `${rota} (computador)`);
  }
  await page.goto("/inicio");
  await abrirMenuDaPessoa(page);
  await verificar(page, "menu da pessoa aberto (computador)");
});

test("complete seu cadastro e cadastro público (computador)", async ({ page }) => {
  await page.goto("/cadastrar");
  await verificar(page, "/cadastrar (computador)");
  await entrarCom(page, "incompleto1@teste.local");
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await verificar(page, "/completar-cadastro (computador)");
});

test("administrador e líder: centrais, aprovações, usuários e telas de gestão", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  for (const rota of ["/inicio", "/usuarios", "/aprovacoes", `/ministerios/${LOUVOR}`, `/ministerios/${LOUVOR}/equipe`, `/ministerios/${LOUVOR}/ajustes`, `/ministerios/${LOUVOR}/louvor/regras/historico`, `/avisos/gerenciar/novo`, "/estudos/gerenciar/novo"]) {
    await page.goto(rota);
    await verificar(page, `${rota} (computador)`);
  }
});
