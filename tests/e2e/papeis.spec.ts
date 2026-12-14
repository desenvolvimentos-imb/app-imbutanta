// T062 (História 6): gerir papéis e acesso. Só o administrador acessa a tela de usuários.
import { linkDoMenu } from "./ajuda/navegacao";
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";
import { acoesDe, buscarUsuario, fecharFolha } from "./ajuda/listas";
import { DADOS_META } from "./ajuda/dados-pessoais";

type Situacao = "pendente" | "aprovado" | "recusado" | "acesso_removido";

// Espera (até 5 s) o papel gravado no banco ficar igual ao esperado: a ação do servidor é assíncrona.
async function esperarPapel(id: string, papel: string) {
  await expect
    .poll(async () => (await clienteAdmin().from("perfis").select("papel").eq("id", id).single()).data?.papel)
    .toBe(papel);
}

// Cria uma pessoa com a situação desejada (nome único, para não mexer nas contas do seed).
async function criarPessoa(prefixo: string, situacao: Situacao = "aprovado") {
  const nome = `${prefixo} ${Date.now()}${Math.floor(Math.random() * 100)}`;
  const email = emailNovo("papeis");
  const admin = clienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: SENHA,
    email_confirm: true,
    user_metadata: { ...DADOS_META, nome },
  });
  if (error) throw error;
  await admin.from("perfis").update({ situacao, papel: "membro" }).eq("id", data.user.id);
  return { nome, email, id: data.user.id };
}

// Desde a 002 não existe papel global "líder": o administrador só alterna entre membro e administrador.
test("administrador promove membro a administrador; a pessoa conectada vê a mudança sem novo login", async ({ browser, page }) => {
  const pessoa = await criarPessoa("Promovida");

  // A pessoa já está conectada como membro, em outro aparelho.
  const ctxPessoa = await browser.newContext();
  const paginaPessoa = await ctxPessoa.newPage();
  await entrarCom(paginaPessoa, pessoa.email);
  await expect(paginaPessoa).toHaveURL(/\/inicio/);
  await expect(await linkDoMenu(paginaPessoa, "Usuários")).toHaveCount(0);

  // O administrador muda o papel.
  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  await buscarUsuario(page, pessoa.nome);
  let acoes = await acoesDe(page, pessoa.nome);
  // 028: o painel mostra o rótulo "Papel" e o botão "Alterar papel" sem repetir o nome (o título já o diz); o nome acessível segue completo.
  await expect(acoes.getByRole("button", { name: `Alterar papel de ${pessoa.nome}` })).toHaveText("Alterar papel");
  await acoes.getByLabel(`Papel de ${pessoa.nome}`, { exact: true }).selectOption("administrador");
  await acoes.getByRole("button", { name: `Alterar papel de ${pessoa.nome}` }).click();
  await esperarPapel(pessoa.id, "administrador");

  // Sem sair e entrar de novo, basta atualizar.
  await paginaPessoa.reload();
  await expect(await linkDoMenu(paginaPessoa, "Usuários")).toBeVisible();

  // Volta a membro e a mudança também vale na hora.
  await fecharFolha(page);
  acoes = await acoesDe(page, pessoa.nome);
  await acoes.getByLabel(`Papel de ${pessoa.nome}`, { exact: true }).selectOption("membro");
  await acoes.getByRole("button", { name: `Alterar papel de ${pessoa.nome}` }).click();
  await esperarPapel(pessoa.id, "membro");
  await paginaPessoa.goto("/usuarios");
  await expect(paginaPessoa).toHaveURL(/\/inicio/);
  await ctxPessoa.close();
});

test("quem lidera um ministério e o membro comum não acessam a gestão de usuários", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/usuarios");
  await expect(page).toHaveURL(/\/inicio/);
  await page.context().clearCookies();

  await entrarCom(page, "membro@teste.local");
  await page.goto("/usuarios");
  await expect(page).toHaveURL(/\/inicio/);
});

test("remover e restaurar acesso; reaprovar cadastro recusado", async ({ browser, page }) => {
  const pessoa = await criarPessoa("Acesso");
  const recusada = await criarPessoa("Recusada", "recusado");

  const ctx = await browser.newContext();
  const paginaPessoa = await ctx.newPage();
  await entrarCom(paginaPessoa, pessoa.email);
  await expect(paginaPessoa).toHaveURL(/\/inicio/);

  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  await buscarUsuario(page, pessoa.nome);

  await (await acoesDe(page, pessoa.nome)).getByRole("button", { name: `Remover acesso de ${pessoa.nome}` }).click();
  // A pessoa sai de "Aprovados" quando a lista nova chega do servidor (e a folha fecha junto).
  await expect(page.getByRole("list", { name: "Aprovados" }).getByRole("listitem").filter({ hasText: pessoa.nome })).toHaveCount(0);
  await buscarUsuario(page, pessoa.nome);
  await expect((await acoesDe(page, pessoa.nome)).getByRole("button", { name: `Restaurar acesso de ${pessoa.nome}` })).toBeVisible();
  await fecharFolha(page);
  await paginaPessoa.goto("/inicio");
  await expect(paginaPessoa).toHaveURL(/\/acesso-removido/);

  await (await acoesDe(page, pessoa.nome)).getByRole("button", { name: `Restaurar acesso de ${pessoa.nome}` }).click();
  await expect(page.getByRole("list", { name: "Acesso removido" }).getByRole("listitem").filter({ hasText: pessoa.nome })).toHaveCount(0);
  await buscarUsuario(page, pessoa.nome);
  await expect((await acoesDe(page, pessoa.nome)).getByRole("button", { name: `Remover acesso de ${pessoa.nome}` })).toBeVisible();
  await fecharFolha(page);
  await paginaPessoa.goto("/inicio");
  await expect(paginaPessoa).toHaveURL(/\/inicio/);

  await buscarUsuario(page, recusada.nome);
  await (await acoesDe(page, recusada.nome)).getByRole("button", { name: `Reaprovar ${recusada.nome}` }).click();
  // A pessoa sai de "Cadastros recusados" quando a lista nova chega (e a folha fecha junto).
  await expect(page.getByRole("list", { name: "Cadastros recusados" }).getByRole("listitem").filter({ hasText: recusada.nome })).toHaveCount(0);
  await expect(page.getByRole("button", { name: `Reaprovar ${recusada.nome}` })).toHaveCount(0);
  const { data } = await clienteAdmin().from("perfis").select("situacao, papel").eq("id", recusada.id).single();
  expect(data).toEqual({ situacao: "aprovado", papel: "membro" });
  await ctx.close();
});

test("o único administrador não consegue rebaixar-se nem remover o próprio acesso", async ({ page }) => {
  const admin = clienteAdmin();
  const { data: admins } = await admin.from("perfis").select("id").eq("situacao", "aprovado").eq("papel", "administrador");
  test.skip(admins?.length !== 1, "Há mais de um administrador no banco local; o caso é coberto no pgTAP.");

  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  await buscarUsuario(page, "Ana Administradora");

  const acoes = await acoesDe(page, "Ana Administradora");
  await acoes.getByLabel("Papel de Ana Administradora", { exact: true }).selectOption("membro");
  await acoes.getByRole("button", { name: "Alterar papel de Ana Administradora" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("sem administrador");

  // A lista é atualizada mesmo na falha: a folha fecha e o erro aparece acima da lista. Abre de novo para a segunda tentativa.
  await fecharFolha(page);
  await (await acoesDe(page, "Ana Administradora")).getByRole("button", { name: "Remover acesso de Ana Administradora" }).click();
  await expect(page.locator("p[role=alert]").first()).toContainText("sem administrador");

  const { data } = await admin.from("perfis").select("papel, situacao").eq("email", "admin@teste.local").single();
  expect(data).toEqual({ papel: "administrador", situacao: "aprovado" });
});
