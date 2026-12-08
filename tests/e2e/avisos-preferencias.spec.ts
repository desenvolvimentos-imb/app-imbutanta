// 015: "Preferências de avisos" ponta a ponta (celular). As pessoas são fictícias e criadas aqui; Marta e Lucas, do seed, só são LIDOS (nenhuma preferência é mudada neles).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

const chave = (page: Page, categoria: string, canal: "No app" | "No aparelho") =>
  page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2, name: categoria, exact: true }) }).getByRole("switch", { name: new RegExp(`^${canal}`) });

test("a tela mostra uma linha por categoria com as duas chaves, e Gestão não aparece para quem não decide", async ({ page }) => {
  await entrarCom(page, "membro@teste.local"); // Marta: participante, não líder
  await page.goto("/conta/avisos");
  await expect(page.getByRole("heading", { level: 1, name: "Preferências de avisos" })).toBeVisible();
  for (const nome of ["Escalas e trocas", "Disponibilidade", "Informativos", "Estudos"]) {
    await expect(page.getByRole("heading", { level: 2, name: nome, exact: true })).toBeVisible();
    await expect(chave(page, nome, "No app")).toBeVisible();
    await expect(chave(page, nome, "No aparelho")).toBeVisible();
  }
  await expect(page.getByRole("heading", { level: 2, name: "Gestão", exact: true })).toHaveCount(0);
  await semRolagemHorizontal(page, "/conta/avisos (celular)");
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});

test("Gestão aparece para quem lidera um ministério", async ({ page }) => {
  await entrarCom(page, "lider@teste.local"); // Lucas: líder do Louvor
  await page.goto("/conta/avisos");
  await expect(page.getByRole("heading", { level: 2, name: "Gestão", exact: true })).toBeVisible();
});

test("os padrões da spec aparecem, e 'No aparelho' fica desabilitada com explicação enquanto não há aparelho ativado", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Padroes");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/avisos");
  for (const nome of ["Escalas e trocas", "Disponibilidade", "Informativos", "Estudos"]) await expect(chave(page, nome, "No app")).toHaveAttribute("aria-checked", "true");
  await expect(chave(page, "Escalas e trocas", "No aparelho")).toHaveAttribute("aria-checked", "true");
  await expect(chave(page, "Informativos", "No aparelho")).toHaveAttribute("aria-checked", "false");
  await expect(chave(page, "Estudos", "No aparelho")).toHaveAttribute("aria-checked", "false");
  await expect(chave(page, "Escalas e trocas", "No aparelho")).toBeDisabled();
  await expect(page.getByText("Só funciona depois de ativar este ou outro aparelho.").first()).toBeVisible();
});

test("mudar uma chave e o lembrete persiste depois de recarregar", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Persiste");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/avisos");
  await chave(page, "Estudos", "No app").click();
  await expect(chave(page, "Estudos", "No app")).toHaveAttribute("aria-checked", "false");
  await page.getByLabel("Na véspera").check();
  await expect(page.getByLabel("Na véspera")).toBeChecked();
  await page.reload();
  await expect(chave(page, "Estudos", "No app")).toHaveAttribute("aria-checked", "false");
  await expect(chave(page, "Estudos", "No aparelho")).toHaveAttribute("aria-checked", "false");
  await expect(page.getByLabel("Na véspera")).toBeChecked();
  // Voltar ao padrão também persiste.
  await chave(page, "Estudos", "No app").click();
  await page.reload();
  await expect(chave(page, "Estudos", "No app")).toHaveAttribute("aria-checked", "true");
});

test("pelo teclado: a chave é um interruptor que anuncia o estado e muda com a barra de espaço", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Teclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/avisos");
  const alvo = chave(page, "Informativos", "No app");
  await alvo.focus();
  await expect(alvo).toBeFocused();
  await expect(alvo).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Space");
  await expect(alvo).toHaveAttribute("aria-checked", "false");
  // "No aparelho" fica desabilitada com "No app" desligado, com a explicação ligada à chave.
  const aparelho = chave(page, "Informativos", "No aparelho");
  await expect(aparelho).toBeDisabled();
  await expect(page.getByText('Ligue "No app" para receber também no aparelho.')).toBeVisible();
});

test("desligar uma categoria impede o aviso novo; quem não desligou recebe", async ({ page }) => {
  const [desligou, controle] = await Promise.all([criarPessoaSemPendencias("Desliga"), criarPessoaSemPendencias("Controle")]);
  await entrarCom(page, desligou.email);
  await page.goto("/conta/avisos");
  await chave(page, "Informativos", "No app").click();
  await expect(chave(page, "Informativos", "No app")).toHaveAttribute("aria-checked", "false");

  // Outra conta (o administrador do banco local) publica um informativo geral: os gatilhos criam os avisos.
  const admin = clienteAdmin();
  const { data: informativo, error } = await admin
    .from("informativos")
    .insert({ titulo: `Informativo de preferências ${Date.now()}`, texto: "Texto fictício.", situacao: "publicado", publicado_em: new Date().toISOString() })
    .select("id")
    .single();
  if (error) throw error;
  try {
    await page.goto("/avisos");
    await expect(page.getByText("Nenhum aviso por enquanto.")).toBeVisible();
    await page.context().clearCookies();
    await entrarCom(page, controle.email);
    await page.goto("/avisos");
    await expect(page.getByText(/Novo informativo/)).toBeVisible();
  } finally {
    await admin.from("informativos").delete().eq("id", informativo!.id);
  }
});

test("a página de conta leva às preferências de avisos", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Caminho");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta");
  await page.getByRole("link", { name: "Mudar preferências de avisos" }).click();
  await expect(page).toHaveURL(/\/conta\/avisos$/);
  await expect(page.getByRole("link", { name: /Voltar/ })).toBeVisible();
});
