// 013 / História 3: número de outro país (país escolhido na lista, validação por país, sem perder o digitado ao alternar).
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { continuarParaSobreVoce, DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";

const OPCAO = "Meu número é de outro país";

test("a opção troca o campo, a lista tem o +código com o Brasil primeiro, Portugal é aceito e 12345 recusado", async ({ page }) => {
  await page.goto("/cadastrar");
  await page.getByLabel("Nome", { exact: true }).fill("Pessoa Portuguesa");
  await page.getByLabel("Email").fill(emailNovo("pt"));
  await page.getByLabel("Senha").fill(SENHA);
  await continuarParaSobreVoce(page);
  const campo = page.getByLabel("Telefone (WhatsApp)");
  await expect(page.getByLabel("País do número")).toHaveCount(0);

  await page.getByLabel(OPCAO).check();
  const pais = page.getByLabel("País do número");
  await expect(pais).toBeVisible();
  const opcoes = await pais.locator("option").allTextContents();
  expect(opcoes[0]).toBe("Escolha o país");
  expect(opcoes[1]).toContain("Brasil (+55)");
  expect(opcoes).toContain("Portugal (+351)");

  await pais.selectOption({ label: "Portugal (+351)" });
  await expect(page.getByText(/Exemplo neste país/)).toBeVisible();

  await page.getByLabel("Feminino", { exact: true }).check();
  await page.getByLabel(/Tenho 18 anos ou mais/).check();

  await campo.fill("12345");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.locator("#telefone-erro")).toContainText("Portugal");

  await campo.fill("912 345 678");
  // 021: depois de um erro no passo 2 a senha (passo 1) continua preenchida na tela, para não obrigar a voltar só para digitá-la.
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText(/enviamos um link/i)).toBeVisible();
});

test("sem escolher o país, o número internacional é recusado com a mensagem de país", async ({ page }) => {
  await page.goto("/cadastrar");
  await page.getByLabel("Nome", { exact: true }).fill("Pessoa Sem Pais");
  await page.getByLabel("Email").fill(emailNovo("sempais"));
  await page.getByLabel("Senha").fill(SENHA);
  await continuarParaSobreVoce(page);
  await page.getByLabel(OPCAO).check();
  await page.getByLabel("Feminino", { exact: true }).check();
  await page.getByLabel(/Tenho 18 anos ou mais/).check();
  await page.getByLabel("Telefone (WhatsApp)").fill("912345678");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByText("Escolha o país do número na lista.")).toBeVisible();
});

test("alternar entre brasileiro e outro país preserva o digitado em cada modo", async ({ page }) => {
  await page.goto("/cadastrar");
  await continuarParaSobreVoce(page);
  const campo = page.getByLabel("Telefone (WhatsApp)");
  await campo.fill("11956732628");
  await page.getByLabel(OPCAO).check();
  await page.getByLabel("País do número").selectOption({ label: "Portugal (+351)" });
  await campo.fill("912345678");
  await page.getByLabel(OPCAO).uncheck();
  await expect(campo).toHaveValue("(11) 95673-2628");
  await page.getByLabel(OPCAO).check();
  await expect(campo).toHaveValue("912345678");
  await expect(page.getByLabel("País do número")).toHaveValue("PT");
  await expect(page.getByLabel(OPCAO)).toBeFocused();
});

test("salvar um número internacional em Minha conta mostra a opção marcada ao reabrir", async ({ page }) => {
  const email = emailNovo("intl");
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome: "Pessoa Conta Intl" } });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  await entrarCom(page, email);
  await page.goto("/conta");

  await page.getByLabel(OPCAO).check();
  await page.getByLabel("País do número").selectOption({ label: "Portugal (+351)" });
  await page.getByLabel("Telefone (WhatsApp)").fill("912 345 678");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Seus dados foram salvos." })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel(OPCAO)).toBeChecked();
  await expect(page.getByLabel("País do número")).toHaveValue("PT");
  await expect(page.getByLabel("Telefone (WhatsApp)")).toHaveValue("912345678");
});
