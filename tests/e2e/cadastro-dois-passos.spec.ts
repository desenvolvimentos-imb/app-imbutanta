// 021: criar conta em dois passos, num único formulário. Só dados fictícios.
// O que importa provar: "Continuar" só troca o passo (sem rede, sem guardar nada no aparelho), voltar não perde o digitado,
// recarregar recomeça do passo 1, e um erro do servidor reabre o passo onde está o campo.
import { expect, test } from "@playwright/test";
import { preencherDadosPessoais } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";

const CONTINUAR = { name: "Continuar", exact: true } as const;

async function passo1(page: import("@playwright/test").Page, nome = "Pessoa Dois Passos", email = emailNovo("passos")) {
  await page.goto("/cadastrar");
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
  return email;
}

test("começa no passo 1 de 2: só nome, email e senha na tela; o passo 2 existe, mas escondido", async ({ page }) => {
  await page.goto("/cadastrar");
  await expect(page.getByText("Passo 1 de 2")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Passos do cadastro" })).toHaveAttribute("aria-valuetext", "Passo 1 de 2");
  await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar com Google" })).toBeVisible();
  await expect(page.getByLabel("Telefone (WhatsApp)")).toBeHidden();
  await expect(page.getByRole("button", { name: "Criar conta" })).toHaveCount(0); // sem botão de envio no passo 1
  await expect(page.getByText("Pelo menos 8 caracteres, com letras e números.")).toBeVisible();
});

test("Continuar não valida: com o passo 1 vazio, vai ao passo 2 sem erro e sem nenhuma requisição", async ({ page }) => {
  await page.goto("/cadastrar");
  const requisicoes: string[] = [];
  // O Next pré-carrega (GET ?_rsc=) os links visíveis da página, o que não tem relação com "Continuar": só o que não é pré-carga nem arquivo estático do próprio app conta.
  page.on("request", (r) => { if (!r.url().includes("_rsc=") && !r.url().includes("/_next/static/")) requisicoes.push(`${r.method()} ${r.url()}`); });
  await page.getByRole("button", CONTINUAR).click();
  await expect(page.getByText("Passo 2 de 2")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sobre você" })).toBeVisible();
  await expect(page.getByLabel("Telefone (WhatsApp)")).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toBeHidden();
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)")).toHaveCount(0); // sem mensagem de erro (o anunciador de rota do Next não conta)
  expect(requisicoes, "Continuar não faz requisição").toEqual([]);
});

test("nada é guardado no aparelho: localStorage, sessionStorage e cookies de cadastro ficam como estavam", async ({ page }) => {
  await page.goto("/cadastrar");
  const antes = await page.evaluate(() => ({ l: { ...localStorage }, s: { ...sessionStorage } }));
  const cookiesAntes = (await page.context().cookies()).map((c) => c.name).sort();
  await passo1(page);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await preencherDadosPessoais(page);
  const depois = await page.evaluate(() => ({ l: { ...localStorage }, s: { ...sessionStorage } }));
  expect(depois).toEqual(antes);
  expect((await page.context().cookies()).map((c) => c.name).sort()).toEqual(cookiesAntes);
  expect(JSON.stringify(depois)).not.toContain(SENHA);
});

test("Voltar mantém o que foi digitado nos dois passos", async ({ page }) => {
  const email = await passo1(page, "Pessoa Que Volta");
  await page.getByRole("button", CONTINUAR).click();
  await page.getByLabel("Masculino", { exact: true }).check();
  await page.getByLabel("Telefone (WhatsApp)").fill("11956732628");
  await page.getByRole("button", { name: "Voltar" }).click();
  await expect(page.getByText("Passo 1 de 2")).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Pessoa Que Volta");
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await expect(page.getByLabel("Senha")).toHaveValue(SENHA);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByLabel("Masculino", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Telefone (WhatsApp)")).toHaveValue("(11) 95673-2628");
});

test("recarregar a página recomeça do passo 1, com tudo em branco", async ({ page }) => {
  await passo1(page);
  await page.getByRole("button", CONTINUAR).click();
  await expect(page.getByText("Passo 2 de 2")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Passo 1 de 2")).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("");
});

test("erro só do passo 2 reabre o passo 2, com a mensagem junto do campo e a senha ainda preenchida", async ({ page }) => {
  await passo1(page);
  await page.getByRole("button", CONTINUAR).click();
  await page.getByRole("button", { name: "Criar conta" }).click(); // sem sexo, telefone nem idade
  await expect(page.getByText("Passo 2 de 2")).toBeVisible();
  await expect(page.getByText("Escolha o sexo: Masculino ou Feminino.")).toBeVisible();
  await expect(page.locator("#telefone-erro")).toBeVisible();
  // A senha continua no passo 1 (escondido): quem corrige o passo 2 não precisa voltar só para digitá-la de novo.
  await expect(page.getByLabel("Senha")).toHaveValue(SENHA);
});

test("erro do passo 1 reabre o passo 1, mesmo se o passo 2 também tiver erro", async ({ page }) => {
  await page.goto("/cadastrar");
  await page.getByLabel("Nome", { exact: true }).fill("   ");
  await page.getByLabel("Email").fill(emailNovo("fraca"));
  await page.getByLabel("Senha").fill("abc");
  await page.getByRole("button", CONTINUAR).click();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Passo 1 de 2")).toBeVisible();
  await expect(page.getByText(/informe o seu nome/i)).toBeVisible();
  await expect(page.getByText("A senha precisa ter pelo menos 8 caracteres.")).toBeVisible();
});

test("ao passar de passo, o indicador recebe o foco (leitor de tela anuncia o passo)", async ({ page }) => {
  await passo1(page);
  await page.getByRole("button", CONTINUAR).click();
  await expect(page.getByRole("progressbar", { name: "Passos do cadastro" })).toHaveAttribute("aria-valuetext", "Passo 2 de 2");
  const noIndicador = await page.evaluate(() => document.activeElement?.querySelector("[role=progressbar]") !== null);
  expect(noIndicador).toBe(true);
});

test("a barra de ação fica fixa no pé do celular e vira fileira de botões no computador", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/cadastrar");
  const barra = page.locator("[data-barra-de-acao]");
  expect(await barra.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
  // Enquanto a barra existe, a barra inferior de navegação não aparece (a tela de entrada nem tem navegação).
  await page.setViewportSize({ width: 1280, height: 800 });
  expect(await barra.evaluate((el) => getComputedStyle(el).position)).not.toBe("fixed");
});
