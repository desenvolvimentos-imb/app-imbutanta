// 030 / T054: privacidade da Bíblia no que a app permite HOJE, sem corpus publicado (a trava de persistência está ligada, mas só o aceite grava).
// Cobre: política de privacidade pública explica a base legal da Bíblia; Meus dados mostra a seção Bíblia (sem decisão ainda) e NÃO oferece
// retirar/apagar quando não há nada guardado; /biblia mostra o aviso antes do aceite (BLIVRE publicada) sem gravar nada; com aceite, a posição é guardada e retomada (T022).
// T054 fechado no PR 6: recusa sem persistência, aceite, retirada e apagar de ponta a ponta. Contas 100% FICTÍCIAS. Nenhum texto bíblico.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";

async function pessoaAprovada() {
  const admin = clienteAdmin();
  const email = emailNovo("biblia.privacidade");
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome: `Privacidade ${Date.now()}` } });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  return { email };
}

test("a política de privacidade (pública) explica consentimento específico, retirada e que sem aceite nada é guardado", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Bíblia no app" })).toBeVisible();
  await expect(page.getByText("consentimento específico").first()).toBeVisible();
  await expect(page.getByText("Sem aceite, nada é guardado")).toBeVisible();
  await expect(page.getByText("retirar o consentimento a qualquer momento")).toBeVisible();
});

test("Meus dados: seção Bíblia explica a decisão e, sem nada guardado, não oferece retirar nem apagar", async ({ page }) => {
  const { email } = await pessoaAprovada();
  await entrarCom(page, email);
  await page.goto("/meus-dados");
  await expect(page.getByRole("heading", { name: /Bíblia: sua decisão sobre guardar marcações/ })).toBeVisible();
  await expect(page.getByText("Não há nada registrado nesta seção.").last()).toBeVisible();
  await expect(page.getByTestId("acoes-biblia")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Retirar meu consentimento" })).toHaveCount(0);
});

const bancoPessoal = async (page: import("@playwright/test").Page): Promise<string[]> => {
  const nomes = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name ?? "") : []));
  return nomes.filter((n) => n.startsWith("imbutanta-biblia-pessoal"));
};

test("/biblia mostra o aviso antes do aceite e, sem aceitar, não grava nada no aparelho", async ({ page }) => {
  const { email } = await pessoaAprovada();
  await entrarCom(page, email);
  await page.goto("/biblia");
  await expect(page.getByRole("button", { name: "Aceitar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Agora não" })).toBeVisible();
  expect(await bancoPessoal(page)).toEqual([]);
});

// A posição só é guardada depois que o capítulo renderiza de verdade (T070): sem o corpus importado (CI, ambientes novos), não há o que guardar.
async function corpusImportado(): Promise<boolean> {
  const { count } = await clienteAdmin().from("biblia_versiculos").select("*", { count: "exact", head: true });
  return (count ?? 0) > 0;
}

test("T022: com aceite, o capítulo lido é guardado e a leitura sem endereço retoma dele; sem aceite a abertura é a padrão", async ({ page }) => {
  test.skip(!(await corpusImportado()), "precisa do corpus da BLIVRE importado (dados-locais/, fora do Git)");
  const { email } = await pessoaAprovada();
  await entrarCom(page, email);
  await page.goto("/biblia");
  await page.getByRole("button", { name: "Aceitar" }).click();
  await expect(page.getByRole("button", { name: "Aceitar" })).toHaveCount(0);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
  await expect.poll(async () => (await bancoPessoal(page)).length, { timeout: 15_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(2000); // envio da posição ao servidor depois da renderização
  await page.goto("/biblia");
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
});

test("T054: recusar não guarda nada; aceitar, retirar o consentimento e apagar de ponta a ponta", async ({ page }) => {
  // Recusa: a decisão é registrada, mas nada é guardado no aparelho (nem ao abrir um capítulo).
  const recusa = await pessoaAprovada();
  await entrarCom(page, recusa.email);
  await page.goto("/biblia");
  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page.getByRole("button", { name: "Aceitar" })).toHaveCount(0);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await page.waitForTimeout(1500);
  expect(await bancoPessoal(page)).toEqual([]);

  // Aceite, retirada e apagar precisam do que foi lido: sem o corpus (CI) não há posição para guardar nem apagar.
  test.skip(!(await corpusImportado()), "a parte do aceite e do apagar precisa do corpus da BLIVRE importado (dados-locais/, fora do Git)");
  const { email } = await pessoaAprovada();
  await page.context().clearCookies();
  await entrarCom(page, email);
  await page.goto("/biblia");
  await page.getByRole("button", { name: "Aceitar" }).click();
  await expect(page.getByRole("button", { name: "Aceitar" })).toHaveCount(0);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
  await expect.poll(async () => (await bancoPessoal(page)).length, { timeout: 15_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(2000); // envio da posição ao servidor

  await page.goto("/meus-dados");
  await page.getByRole("button", { name: "Retirar meu consentimento" }).click();
  await expect(page.getByRole("button", { name: "Retirar meu consentimento" })).toHaveCount(0);

  await page.getByRole("button", { name: "Apagar o que a Bíblia guardou" }).click();
  await page.getByRole("button", { name: "Apagar definitivamente" }).click();
  await expect(page.getByText("Marcações, posição de leitura e versão padrão foram apagadas.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Apagar o que a Bíblia guardou" })).toHaveCount(0);
});
