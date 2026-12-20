// 013 / História 1: cadastro com sexo, telefone (WhatsApp) e confirmação de idade; conta incompleta fora da fila.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { continuarParaSobreVoce, preencherDadosPessoais } from "./ajuda/dados-pessoais";
import { emailNovo, esperarEmail, extrairLink, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";

async function preencherBasico(page: import("@playwright/test").Page, email: string, nome = "Pessoa Cadastro Completo") {
  await page.getByLabel("Nome", { exact: true }).fill(nome);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Senha").fill(SENHA);
}

test("a tela explica para que servem o sexo e o telefone, ao lado de cada campo", async ({ page }) => {
  await page.goto("/cadastrar");
  await continuarParaSobreVoce(page); // 021: sexo e telefone ficam no passo 2 ("Sobre você")
  await expect(page.getByText("Usado para compor as vozes das escalas do Louvor. Só líderes e administradores veem.")).toBeVisible();
  await expect(page.getByText("Líderes e administradores usam para entrar em contato sobre escalas. Só eles veem.")).toBeVisible();
  await expect(page.getByText("Exemplo: (11) 95673-2628")).toBeVisible();
  await expect(page.getByLabel("Telefone (WhatsApp)")).toHaveAttribute("inputmode", "numeric");
  await expect(page.getByLabel("Feminino", { exact: true })).not.toBeChecked();
  await expect(page.getByLabel("Masculino", { exact: true })).not.toBeChecked();
});

test("faltando sexo, telefone e a caixa de idade, mostra quais campos corrigir sem apagar o que foi digitado", async ({ page }) => {
  const email = emailNovo("faltam");
  await page.goto("/cadastrar");
  await preencherBasico(page, email);
  await continuarParaSobreVoce(page);
  // O formulário não usa a validação do navegador: quem valida é o servidor (e a tela volta ao passo do campo com erro).
  await page.getByRole("button", { name: "Criar conta" }).click();

  await expect(page.getByText("Escolha o sexo: Masculino ou Feminino.")).toBeVisible();
  await expect(page.getByText(/Informe o seu telefone/)).toBeVisible();
  await expect(page.getByText(/Confirme que você tem 18 anos/)).toBeVisible();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Pessoa Cadastro Completo");
  await expect(page.getByLabel("Email")).toHaveValue(email);
});

test("telefone fixo é recusado com mensagem e exemplo, e a máscara aparece enquanto digita", async ({ page }) => {
  await page.goto("/cadastrar");
  await preencherBasico(page, emailNovo("fixo"));
  await continuarParaSobreVoce(page);
  await page.getByLabel("Feminino", { exact: true }).check();
  await page.getByLabel(/Tenho 18 anos ou mais/).check();
  await page.getByLabel("Telefone (WhatsApp)").pressSequentially("1133334444");
  await expect(page.getByLabel("Telefone (WhatsApp)")).toHaveValue("(11) 33334-444");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText(/Este parece um telefone fixo/)).toBeVisible();
});

test("sem a caixa de idade o cadastro não conclui", async ({ page }) => {
  await page.goto("/cadastrar");
  await preencherBasico(page, emailNovo("semidade"));
  await preencherDadosPessoais(page, { idade: false });
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText(/Confirme que você tem 18 anos/)).toBeVisible();
  await expect(page.getByText(/enviamos um link/i)).toHaveCount(0);
});

test("cadastro válido: confirma o e-mail, vê a espera e o administrador vê a conta na fila", async ({ page, browser }) => {
  const email = emailNovo("completo");
  const nome = `Pessoa Cadastro Completo ${Date.now()}`;
  await page.goto("/cadastrar");
  await preencherBasico(page, email, nome);
  await preencherDadosPessoais(page);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText(/enviamos um link/i)).toBeVisible();

  await page.goto(extrairLink(await esperarEmail(email), "/auth/confirmar"));
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);

  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  await entrarCom(admin, "admin@teste.local");
  await admin.goto("/aprovacoes");
  // O banco local pode ter cadastros anteriores que empurram o novo para a próxima página.
  const busca = admin.getByRole("searchbox", { name: "Buscar cadastro por nome" });
  if (await busca.isVisible()) await busca.fill(nome);
  await expect(admin.getByText(nome, { exact: true })).toBeVisible();
  await ctx.close();
});

test("pendente incompleta (do seed) cai em /completar-cadastro e não está na fila do administrador", async ({ page, browser }) => {
  await entrarCom(page, "pendente@teste.local");
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await page.goto("/aguardando-aprovacao");
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await expect(page.getByRole("button", { name: "Agora não" })).toHaveCount(0);

  const ctx = await browser.newContext();
  const admin = await ctx.newPage();
  await entrarCom(admin, "admin@teste.local");
  await admin.goto("/aprovacoes");
  await expect(admin.getByText("Paulo Pendente")).toHaveCount(0);
  await ctx.close();
});

test("a pendente (entrou sem os dados) completa o cadastro e segue para a espera", async ({ page }) => {
  const email = emailNovo("completar");
  const { error } = await clienteAdmin().auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { nome: "Pessoa Que Completa" } });
  expect(error).toBeNull();

  await entrarCom(page, email);
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await page.getByRole("button", { name: "Salvar e continuar" }).click();
  await expect(page.getByText("Escolha o sexo: Masculino ou Feminino.")).toBeVisible();

  await preencherDadosPessoais(page, { sexo: "Masculino" });
  await page.getByRole("button", { name: "Salvar e continuar" }).click();
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);
});
