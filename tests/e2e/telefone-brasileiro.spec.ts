// 013 / História 2: telefone brasileiro com máscara, colar em vários formatos e recusas com a mensagem certa.
import { expect, test } from "@playwright/test";
import { continuarParaSobreVoce, preencherDadosPessoais } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";

const CAMPO = "Telefone (WhatsApp)";

async function abrir(page: import("@playwright/test").Page) {
  await page.goto("/cadastrar");
  await page.getByLabel("Nome", { exact: true }).fill("Pessoa Telefone");
  await page.getByLabel("Email").fill(emailNovo("tel"));
  await page.getByLabel("Senha").fill(SENHA);
  await continuarParaSobreVoce(page); // 021: o telefone fica no passo 2
}

test("a máscara aparece enquanto digita e colar em três formatos dá o mesmo resultado", async ({ page }) => {
  await abrir(page);
  const campo = page.getByLabel(CAMPO);
  await campo.pressSequentially("11956732628");
  await expect(campo).toHaveValue("(11) 95673-2628");
  for (const colado of ["+55 11 95673-2628", "11 95673 2628", "(11) 95673-2628", "5511956732628"]) {
    await campo.fill("");
    await campo.fill(colado);
    await expect(campo).toHaveValue("(11) 95673-2628");
  }
});

const RECUSAS: [string, string, RegExp][] = [
  ["letras", "11 9567abcd", /Exemplo: \(11\) 95673-2628/],
  ["10 dígitos", "1195673262", /Exemplo: \(11\) 95673-2628/],
  ["DDD 20", "20956732628", /O DDD informado não existe/],
  ["fixo", "1134567890", /telefone fixo/],
  ["repetidos", "11999999999", /dígitos repetidos/],
];

for (const [nome, numero, mensagem] of RECUSAS) {
  test(`recusa ${nome} com a mensagem e o exemplo`, async ({ page }) => {
    await abrir(page);
    await preencherDadosPessoais(page, { telefone: numero });
    await page.getByRole("button", { name: "Criar conta" }).click();
    const erro = page.locator("#telefone-erro");
    await expect(erro).toBeVisible();
    await expect(erro).toContainText(mensagem);
    await expect(erro).toContainText("(11) 95673-2628");
  });
}

test("Backspace, Delete, setas e Tab funcionam com a máscara", async ({ page }) => {
  await abrir(page);
  const campo = page.getByLabel(CAMPO);
  await campo.pressSequentially("11956732628");
  await campo.press("Backspace");
  await expect(campo).toHaveValue("(11) 95673-262");
  await campo.press("Backspace");
  await campo.press("Backspace");
  await expect(campo).toHaveValue("(11) 95673-2");
  // "(11) 95673-2": três setas para a esquerda deixam o cursor antes do "3"; Delete apaga esse dígito.
  await campo.press("ArrowLeft", { delay: 0 });
  await campo.press("ArrowLeft");
  await campo.press("ArrowLeft");
  await campo.press("Delete");
  await expect(campo).toHaveValue("(11) 95672");
  await campo.press("Tab");
  await expect(campo).not.toBeFocused();
});

test("duas contas com o mesmo número são aceitas (famílias)", async ({ page }) => {
  for (let i = 0; i < 2; i++) {
    await abrir(page);
    await preencherDadosPessoais(page, { telefone: "11 95673 2628" });
    await page.getByRole("button", { name: "Criar conta" }).click();
    await expect(page.getByText(/enviamos um link/i)).toBeVisible();
  }
});
