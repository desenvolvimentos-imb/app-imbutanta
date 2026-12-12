// 014: "Meus dados" ponta a ponta (celular): tela, download nos dois formatos, confirmação de identidade, limite por hora e página de privacidade.
// As contas são fictícias e criadas aqui (não as do seed), para não gastar o limite de 5 cópias por hora delas.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal, criarPessoaSemPendencias } from "./ajuda/navegacao";

/** SQL como dono do banco local: só para envelhecer o carimbo de entrada e a lista de downloads. */
function sql(comando: string) {
  const nome = execSync("docker ps --format '{{.Names}}' | grep supabase_db | head -1", { encoding: "utf8" }).trim();
  execSync(`docker exec ${nome} psql -U postgres -c "${comando}"`, { stdio: "ignore" });
}

async function baixar(page: Page, botao: RegExp) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: botao }).click()]);
  return download;
}

test("a tela mostra as seis seções, o que fazer com cada dado, o aviso de cuidado e o atalho de exclusão", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Dados");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta");
  await page.getByRole("link", { name: "Ver e baixar meus dados" }).click();
  await expect(page).toHaveURL(/\/meus-dados$/);
  await expect(page.getByRole("heading", { level: 1, name: "Meus dados" })).toBeVisible();
  for (const titulo of ["Dados da conta", "Ministérios e pedidos de entrada", "Escalas", "Disponibilidade", "Resultados do quiz", "Conteúdos que você criou"]) {
    await expect(page.getByRole("heading", { level: 2, name: new RegExp(titulo) })).toBeVisible();
  }
  await expect(page.getByText(pessoa.email).first()).toBeVisible();
  await expect(page.getByText("O arquivo tem seus dados pessoais. Guarde-o com cuidado e não o compartilhe.")).toBeVisible();
  await expect(page.getByText("A exclusão apaga os dados descritos nesta tela.")).toBeVisible();
  await expect(page.getByText("Você ainda não baixou uma cópia.")).toBeVisible();
  await semRolagemHorizontal(page, "/meus-dados (celular)");
});

test("baixa a cópia nos dois formatos e mostra a data do último download", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Baixar");
  await entrarCom(page, pessoa.email);
  await page.goto("/meus-dados");

  const html = await baixar(page, /arquivo \.html/);
  expect(html.suggestedFilename()).toMatch(/\.html$/);
  const conteudoHtml = readFileSync((await html.path())!, "utf8");
  expect(conteudoHtml).toContain(pessoa.email);
  expect(conteudoHtml).toContain("Guarde-o com cuidado");

  const json = await baixar(page, /arquivo \.json/);
  expect(json.suggestedFilename()).toMatch(/\.json$/);
  const dados = JSON.parse(readFileSync((await json.path())!, "utf8"));
  expect(JSON.stringify(dados)).toContain(pessoa.email);

  await page.reload();
  await expect(page.getByText(/Último download: /)).toBeVisible();
});

// O redirecionamento por entrada antiga (303 para a confirmação) é provado com tokens reais em tests/integration/meus-dados-api.test.ts; aqui
// fica o percurso da tela de confirmação: senha errada, senha certa e volta com o formato marcado.
test("confirmar com a senha: erra, acerta e volta com o formato escolhido pronto para baixar", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Confirma");
  await entrarCom(page, pessoa.email);
  await page.goto("/meus-dados/confirmar?formato=estruturado");
  await expect(page.getByRole("heading", { name: "Confirmar identidade" })).toBeVisible();

  await page.getByLabel("Senha").fill("SenhaErrada1");
  await page.getByRole("button", { name: /Confirmar/ }).click();
  await expect(page.getByText("Senha incorreta.")).toBeVisible();

  await page.getByLabel("Senha").fill("Senha1234");
  await page.getByRole("button", { name: /Confirmar/ }).click();
  await expect(page).toHaveURL(/\/meus-dados\?confirmado=1&formato=estruturado/);
  await expect(page.getByText("Identidade confirmada. Baixe agora.")).toBeVisible();
  const download = await baixar(page, /Baixar agora/);
  expect(download.suggestedFilename()).toMatch(/\.json$/);
});

test("o 6º download na hora não entrega arquivo e diz quando tentar de novo; depois do prazo volta a baixar", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Limite");
  await entrarCom(page, pessoa.email);
  await page.goto("/meus-dados");
  for (let i = 0; i < 5; i++) await baixar(page, /arquivo \.json/);

  await page.getByRole("button", { name: /arquivo \.json/ }).click();
  const alerta = page.locator("#alerta-meus-dados");
  await expect(alerta).toContainText(/Você já baixou 5 cópias na última hora\. Tente de novo às \d{2}:\d{2}\./);
  await expect(alerta).toBeFocused();

  sql(`update downloads_meus_dados set baixado_em = now() - interval '61 minutes' where perfil_id = (select id from auth.users where email = '${pessoa.email}')`);
  await page.goto("/meus-dados");
  const download = await baixar(page, /arquivo \.json/);
  expect(download.suggestedFilename()).toMatch(/\.json$/);
});

test("avisos desconhecidos no endereço são ignorados e a falha mostra a mensagem em português", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Alerta");
  await entrarCom(page, pessoa.email);
  await page.goto("/meus-dados?alerta=qualquer-coisa");
  await expect(page.locator("#alerta-meus-dados")).toHaveCount(0);
  await page.goto("/meus-dados?alerta=falha");
  await expect(page.locator("#alerta-meus-dados")).toHaveText("Não conseguimos gerar sua cópia agora. Tente de novo em instantes.");
});

test("sem login nada é entregue; com login, GET na rota de download não existe", async ({ page, playwright, baseURL }) => {
  const anonimo = await playwright.request.newContext({ baseURL });
  const post = await anonimo.post("/meus-dados/baixar", { form: { formato: "estruturado" }, maxRedirects: 0 });
  expect(post.headers()["content-disposition"] ?? "").not.toContain("attachment");
  expect(post.status()).not.toBe(200);
  await anonimo.dispose();

  await page.goto("/meus-dados");
  await expect(page).toHaveURL(/\/entrar/);

  const pessoa = await criarPessoaSemPendencias("Get");
  await entrarCom(page, pessoa.email);
  const get = await page.request.get("/meus-dados/baixar", { maxRedirects: 0 });
  expect(get.status()).toBe(405);
});

test("a página de privacidade, sem login, explica ver e baixar os dados e as classificações dos líderes", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Seus dados, em sua mão" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Classificações dos líderes" })).toBeVisible();
  await expect(page.getByText(/funções, restrições do mês, exceções, grupos familiares/i).first()).toBeVisible();
});

test("axe em Meus dados, na confirmação e nos avisos (celular)", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("AxeCel");
  await entrarCom(page, pessoa.email);
  for (const rota of ["/meus-dados", "/meus-dados/confirmar?formato=leitura", "/meus-dados?alerta=falha", "/meus-dados?alerta=limite&limite=5&ate=2026-12-08T15%3A00%3A00.000Z"]) {
    await page.goto(rota);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${rota} (celular)`).toEqual([]);
    await semRolagemHorizontal(page, `${rota} (celular)`);
  }
});
