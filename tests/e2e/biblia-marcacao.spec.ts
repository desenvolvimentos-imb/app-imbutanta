// 030 (PR 4, T043/T049): marcar versículos e usar uma versão como padrão, só com aceite. Cobre: sem aceite não há botão de marcar; com
// aceite a marcação vale, sobrevive ao recarregar, chega a um aparelho novo (outro contexto, mesma conta) e a OUTRA pessoa nunca a vê;
// desmarcar também se propaga. Contas 100% FICTÍCIAS. Asserções estruturais (que versículo está marcado), nunca o texto bíblico.
// As marcas dependem de o capítulo renderizar: sem o corpus importado (CI, ambientes novos) os testes que precisam dele são pulados.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";

async function pessoaAprovada(rotulo: string) {
  const admin = clienteAdmin();
  const email = emailNovo(`biblia.${rotulo}`);
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome: `Marcacao ${rotulo} ${Date.now()}` } });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  return { email };
}

async function corpusImportado(): Promise<boolean> {
  const { count } = await clienteAdmin().from("biblia_versiculos").select("*", { count: "exact", head: true });
  return (count ?? 0) > 0;
}

const CAPITULO = "/biblia?livro=joao&capitulo=3";
const botao = (page: Page, n: number) => page.getByRole("button", { name: `Marcar o versículo ${n}` });

async function aceitar(page: Page) {
  await page.goto("/biblia");
  await page.getByRole("button", { name: "Aceitar" }).click();
  await expect(page.getByRole("button", { name: "Aceitar" })).toHaveCount(0);
}

test("sem aceite o leitor não oferece marcar versículo", async ({ page }) => {
  const { email } = await pessoaAprovada("sem-aceite");
  await entrarCom(page, email);
  await page.goto(CAPITULO);
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Marcar o versículo/ })).toHaveCount(0);
});

test("com aceite: marca, sobrevive ao recarregar, chega a um aparelho novo, outra pessoa não vê, e desmarcar se propaga", async ({ page, browser }) => {
  test.skip(!(await corpusImportado()), "precisa do corpus da BLIVRE importado (dados-locais/, fora do Git)");
  const { email } = await pessoaAprovada("marca");
  await entrarCom(page, email);
  await aceitar(page);
  await page.goto(CAPITULO);
  await expect(botao(page, 16)).toHaveAttribute("aria-pressed", "false");
  await botao(page, 16).click();
  await expect(botao(page, 16)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#v16")).toHaveAttribute("data-marcado", "true");
  await page.waitForTimeout(2000); // envio ao servidor

  await page.reload();
  await expect(botao(page, 16)).toHaveAttribute("aria-pressed", "true");
  await expect(botao(page, 17)).toHaveAttribute("aria-pressed", "false"); // só o versículo escolhido

  // Aparelho novo (outro contexto, nada guardado nele): a marcação vem do servidor.
  const outroAparelho = await (await browser.newContext()).newPage();
  await entrarCom(outroAparelho, email);
  await outroAparelho.goto(CAPITULO);
  await expect(botao(outroAparelho, 16)).toHaveAttribute("aria-pressed", "true", { timeout: 15_000 });

  // Outra pessoa, mesmo capítulo: nenhuma marca (a marcação é só de quem marcou).
  const { email: email2 } = await pessoaAprovada("outra");
  const outraPessoa = await (await browser.newContext()).newPage();
  await entrarCom(outraPessoa, email2);
  await aceitar(outraPessoa);
  await outraPessoa.goto(CAPITULO);
  await expect(botao(outraPessoa, 16)).toHaveAttribute("aria-pressed", "false");

  // Desmarcar no aparelho novo chega ao primeiro.
  await botao(outroAparelho, 16).click();
  await expect(botao(outroAparelho, 16)).toHaveAttribute("aria-pressed", "false");
  await outroAparelho.waitForTimeout(2000);
  await page.reload();
  await expect(botao(page, 16)).toHaveAttribute("aria-pressed", "false", { timeout: 15_000 });
});

test("com aceite, a versão aberta que já é a padrão diz isso, sem botão", async ({ page }) => {
  test.skip(!(await corpusImportado()), "precisa do corpus da BLIVRE importado (dados-locais/, fora do Git)");
  const { email } = await pessoaAprovada("padrao");
  await entrarCom(page, email);
  await aceitar(page);
  await page.goto(CAPITULO);
  const padrao = page.getByTestId("versao-padrao");
  await expect(padrao).toContainText("é a sua versão padrão.");
  await expect(padrao.getByRole("button")).toHaveCount(0);
});
