// 013 / História 5: em "Minha conta" a pessoa vê e corrige nome, sexo e telefone; vê e-mail e papel só para leitura.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";

async function contaCompleta() {
  const email = emailNovo("conta");
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome: "Pessoa Minha Conta" } });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  return email;
}

test("mostra os dados, o e-mail como login e o papel; salva e persiste ao recarregar", async ({ page }) => {
  const email = await contaCompleta();
  await entrarCom(page, email);
  await page.goto("/conta");

  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Pessoa Minha Conta");
  await expect(page.getByLabel("Feminino", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Telefone (WhatsApp)")).toHaveValue("(11) 95673-2628");
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("O e-mail é o login da conta e não pode ser alterado aqui.")).toBeVisible();
  await expect(page.getByRole("main").getByText("Membro", { exact: true })).toBeVisible();

  await page.getByLabel("Nome", { exact: true }).fill("Pessoa Renomeada");
  await page.getByLabel("Masculino", { exact: true }).check();
  await page.getByLabel("Telefone (WhatsApp)").fill("11987654321");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Seus dados foram salvos." })).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Pessoa Renomeada");
  await expect(page.getByLabel("Masculino", { exact: true })).toBeChecked();
  await expect(page.getByLabel("Telefone (WhatsApp)")).toHaveValue("(11) 98765-4321");
});

test("telefone inválido bloqueia tudo: nem o nome muda; apagar o telefone explica a exclusão da conta", async ({ page }) => {
  await entrarCom(page, await contaCompleta());
  await page.goto("/conta");

  await page.getByLabel("Nome", { exact: true }).fill("Nome Que Nao Vale");
  await page.getByLabel("Telefone (WhatsApp)").fill("1133334444");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(/Este parece um telefone fixo/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue("Pessoa Minha Conta");

  await page.getByLabel("Telefone (WhatsApp)").fill("");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("O telefone é obrigatório. Para remover todos os seus dados, use a exclusão da conta.")).toBeVisible();
});
