// 013 / História 4: quem já tem conta (aprovada, sem sexo ou telefone) completa o cadastro, pode adiar e nunca é bloqueado.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META, preencherDadosPessoais } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarPelaTela } from "./ajuda/login";

async function contaAprovada(prefixo: string, completa: boolean) {
  const email = emailNovo(prefixo);
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email, password: SENHA, email_confirm: true,
    user_metadata: { nome: "Pessoa Antiga", ...(completa ? DADOS_META : {}) },
  });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  return email;
}

test("conta aprovada incompleta vê a tela com a explicação; 'Agora não' leva ao app e dá para ler tudo", async ({ page }) => {
  await entrarPelaTela(page, await contaAprovada("antiga", false));
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await expect(page.getByText("Usado para compor as vozes das escalas do Louvor. Só líderes e administradores veem.")).toBeVisible();
  await expect(page.getByText("Líderes e administradores usam para entrar em contato sobre escalas. Só eles veem.")).toBeVisible();
  await expect(page.getByLabel(/Tenho 18 anos ou mais/)).toHaveCount(0); // conta aprovada não precisa confirmar a idade aqui

  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/inicio/);
  for (const rota of ["/estudos", "/informativos", "/minhas-escalas", "/inicio"]) {
    await page.goto(rota);
    await expect(page).toHaveURL(new RegExp(rota));
  }
});

test("fechar a sessão e entrar de novo mostra a tela outra vez; completar faz a tela sumir", async ({ page, browser }) => {
  const email = await contaAprovada("volta", false);
  await entrarPelaTela(page, email);
  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page).toHaveURL(/\/inicio/);

  const ctx = await browser.newContext();
  const nova = await ctx.newPage();
  await entrarPelaTela(nova, email);
  await expect(nova).toHaveURL(/\/completar-cadastro/);

  await preencherDadosPessoais(nova, { idade: false });
  await nova.getByRole("button", { name: "Salvar e continuar" }).click();
  await expect(nova).toHaveURL(/\/inicio/);
  await nova.goto("/completar-cadastro");
  await expect(nova).toHaveURL(/\/inicio/);
  await ctx.close();
});

test("conta completa nunca vê a tela", async ({ page }) => {
  await entrarPelaTela(page, await contaAprovada("completa", true));
  await expect(page).toHaveURL(/\/inicio/);
  await page.goto("/completar-cadastro");
  await expect(page).toHaveURL(/\/inicio/);
});
