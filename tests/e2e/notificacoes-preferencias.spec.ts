// 015: "Preferências de notificações" ponta a ponta (celular). As pessoas são fictícias e criadas aqui; Marta e Lucas, do seed, só são LIDOS (nenhuma preferência é mudada neles).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

type Escolha = "Não me notificar" | "Só dentro do app" | "Dentro do app e notificação no celular";
const opcao = (page: Page, categoria: string, escolha: Escolha) =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2, name: categoria, exact: true }) }).getByRole("radio", { name: escolha, exact: true });

test("a tela mostra uma escolha por categoria com as três opções, e Gestão não aparece para quem não decide", async ({ page }) => {
  // Pessoa nova (membro, sem liderança): a Marta do seed pode virar líder de um ministério de teste em outro spec da mesma rodada.
  const membro = await criarPessoaSemPendencias("Prefs");
  await entrarCom(page, membro.email);
  await page.goto("/conta/notificacoes");
  await expect(page.getByRole("heading", { level: 1, name: "Preferências de notificações" })).toBeVisible();
  for (const nome of ["Escalas e trocas", "Disponibilidade", "Avisos", "Estudos"]) {
    await expect(page.getByRole("heading", { level: 2, name: nome, exact: true })).toBeVisible();
    for (const escolha of ["Não me notificar", "Só dentro do app", "Dentro do app e notificação no celular"] as const) await expect(opcao(page, nome, escolha)).toBeVisible();
  }
  await expect(page.getByRole("heading", { level: 2, name: "Gestão", exact: true })).toHaveCount(0);
  await semRolagemHorizontal(page, "/conta/notificacoes (celular)");
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});

test("Gestão aparece para quem lidera um ministério", async ({ page }) => {
  await entrarCom(page, "lider@teste.local"); // Lucas: líder do Louvor
  await page.goto("/conta/notificacoes");
  await expect(page.getByRole("heading", { level: 2, name: "Gestão", exact: true })).toBeVisible();
});

test("os padrões da spec aparecem, e a notificação no celular fica desabilitada com explicação enquanto não há aparelho ativado", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Padroes");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  const CELULAR = "Dentro do app e notificação no celular";
  await expect(opcao(page, "Escalas e trocas", CELULAR)).toBeChecked();
  await expect(opcao(page, "Disponibilidade", CELULAR)).toBeChecked();
  for (const nome of ["Avisos", "Estudos", "Agenda"]) await expect(opcao(page, nome, "Só dentro do app")).toBeChecked();
  await expect(opcao(page, "Escalas e trocas", CELULAR)).toBeDisabled();
  await expect(opcao(page, "Avisos", "Só dentro do app")).toBeEnabled();
  await expect(page.getByText("Para receber notificação no celular, ative primeiro este aparelho, no topo da página.").first()).toBeVisible();
});

test("mudar a escolha e o lembrete persiste depois de recarregar", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Persiste");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await opcao(page, "Estudos", "Não me notificar").check();
  await expect(opcao(page, "Estudos", "Não me notificar")).toBeChecked();
  await page.getByLabel("Na véspera").check();
  await expect(page.getByLabel("Na véspera")).toBeChecked();
  await page.reload();
  await expect(opcao(page, "Estudos", "Não me notificar")).toBeChecked();
  await expect(page.getByLabel("Na véspera")).toBeChecked();
  // Voltar para "Só dentro do app" também persiste.
  await opcao(page, "Estudos", "Só dentro do app").check();
  await page.reload();
  await expect(opcao(page, "Estudos", "Só dentro do app")).toBeChecked();
});

test("pelo teclado: as opções são um grupo de escolha que anuncia o estado e muda com as setas", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Teclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  const grupo = page.getByRole("radiogroup", { name: "Avisos", exact: true });
  await expect(grupo).toBeVisible();
  const atual = opcao(page, "Avisos", "Só dentro do app");
  await atual.focus();
  await expect(atual).toBeFocused();
  await expect(atual).toBeChecked();
  await page.keyboard.press("ArrowUp");
  await expect(opcao(page, "Avisos", "Não me notificar")).toBeChecked();
});

test("desligar uma categoria impede a notificação nova; quem não desligou recebe", async ({ page }) => {
  const [desligou, controle] = await Promise.all([criarPessoaSemPendencias("Desliga"), criarPessoaSemPendencias("Controle")]);
  await entrarCom(page, desligou.email);
  await page.goto("/conta/notificacoes");
  await opcao(page, "Avisos", "Não me notificar").check();
  await expect(opcao(page, "Avisos", "Não me notificar")).toBeChecked();

  // Outra conta (o administrador do banco local) publica um aviso geral: os gatilhos criam as notificações.
  const admin = clienteAdmin();
  const { data: aviso, error } = await admin
    .from("avisos")
    .insert({ titulo: `Aviso de preferências ${Date.now()}`, texto: "Texto fictício.", situacao: "publicado", publicado_em: new Date().toISOString() })
    .select("id")
    .single();
  if (error) throw error;
  try {
    await page.goto("/notificacoes");
    await expect(page.getByText("Nenhuma notificação por enquanto.")).toBeVisible();
    await page.context().clearCookies();
    await entrarCom(page, controle.email);
    await page.goto("/notificacoes");
    await expect(page.getByText(/Novo aviso/)).toBeVisible();
  } finally {
    await admin.from("avisos").delete().eq("id", aviso!.id);
  }
});

test("a página de conta leva às preferências de notificações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Caminho");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta");
  await page.getByRole("link", { name: "Mudar preferências de notificações" }).click();
  await expect(page).toHaveURL(/\/conta\/notificacoes$/);
  await expect(page.getByRole("link", { name: /Voltar/ })).toBeVisible();
});
