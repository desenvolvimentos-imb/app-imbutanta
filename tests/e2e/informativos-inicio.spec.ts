// T065 (História 6 da 007): os informativos na tela inicial, no celular. Até 5 itens (fixados primeiro, depois
// os mais recentes), 1 toque para ler (CS-002), "Ver todos", vazio, conta pendente e o atalho de gestão por
// papel. Só dados fictícios (ADR 0010).
import { expect, test } from "@playwright/test";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarInformativoDireto, criarMinisterio, criarPessoa, haDias, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, px: Pessoa, nm: Pessoa, pen: Pessoa;
let X: { id: string; nome: string }, Y: { id: string; nome: string };

test.beforeAll(async () => {
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  px = await criarPessoa("Px", sufixo);
  nm = await criarPessoa("Nm", sufixo);
  pen = await criarPessoa("Pen", sufixo, { situacao: "pendente" });
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  Y = await criarMinisterio(`Ministério Y ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

test.beforeEach(async () => {
  await limparInformativos();
});

const secao = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Informativos" });

test("sem informativos legíveis: mensagem amigável e o acesso à lista completa; 'Estudos' é destino da navegação, não mais 'Em breve'", async ({ page }) => {
  await criarInformativoDireto({ ministerioId: Y.id, titulo: `Só do Y ${sufixo}` }); // o participante de X não o lê
  await entrarCom(page, px.email);
  await page.goto("/inicio");
  await expect(secao(page).getByText("Nenhum informativo no momento.")).toBeVisible();
  await expect(secao(page).getByRole("link", { name: "Ver todos" })).toBeVisible();
  // Os estudos são um destino da navegação principal (012); não há mais espaço reservado "Em breve" no início.
  await expect(page.getByRole("region", { name: "Em breve" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Estudos/ })).toHaveAttribute("href", "/estudos");
});

test("mostra no máximo 5: os fixados primeiro, depois os mais recentes; com escopo e 'Novo'; só o que a pessoa lê", async ({ page }) => {
  const t = (c: string) => `${c} ${sufixo}`;
  await criarInformativoDireto({ ministerioId: null, fixado: true, publicadoEm: haDias(30), titulo: t("Fixado antigo") });
  await criarInformativoDireto({ ministerioId: X.id, publicadoEm: haDias(1), titulo: t("Recente X") });
  await criarInformativoDireto({ ministerioId: null, publicadoEm: haDias(2), titulo: t("Recente geral") });
  await criarInformativoDireto({ ministerioId: null, publicadoEm: haDias(3), titulo: t("Terceiro") });
  await criarInformativoDireto({ ministerioId: null, publicadoEm: haDias(4), titulo: t("Quarto") });
  await criarInformativoDireto({ ministerioId: null, publicadoEm: haDias(5), titulo: t("Sexto fora") });
  await criarInformativoDireto({ ministerioId: Y.id, publicadoEm: haDias(0), titulo: t("Do Y") });
  await criarInformativoDireto({ ministerioId: null, situacao: "rascunho", titulo: t("Rascunho") });

  await entrarCom(page, px.email);
  await page.goto("/inicio");
  const itens = secao(page).getByRole("listitem");
  await expect(itens).toHaveCount(5);
  const textos = await itens.allInnerTexts();
  expect(textos[0]).toContain(t("Fixado antigo"));
  expect(textos[0]).toContain("Fixado");
  expect(textos[1]).toContain(t("Recente X"));
  expect(textos[1]).toContain(X.nome);
  expect(textos[1]).toContain("Novo");
  expect(textos.join("\n")).not.toContain(t("Sexto fora"));
  expect(textos.join("\n")).not.toContain(t("Do Y"));
  expect(textos.join("\n")).not.toContain(t("Rascunho"));
});

test("tocar em um item abre o informativo (1 toque) e 'Ver todos' abre a lista completa", async ({ page }) => {
  const titulo = `Aviso para todos ${sufixo}`;
  await criarInformativoDireto({ ministerioId: null, titulo });
  await entrarCom(page, nm.email);
  await page.goto("/inicio");
  await secao(page).getByRole("link", { name: new RegExp(titulo) }).click();
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();

  await page.goto("/inicio");
  await secao(page).getByRole("link", { name: "Ver todos" }).click();
  await expect(page).toHaveURL(/\/informativos$/);
  await expect(page.getByRole("heading", { level: 1, name: "Informativos" })).toBeVisible();
});

test("conta pendente não vê a seção: vai para 'aguardando aprovação'", async ({ page }) => {
  await criarInformativoDireto({ ministerioId: null, titulo: `Geral ${sufixo}` });
  await entrarCom(page, pen.email);
  await page.goto("/inicio");
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);
  await expect(page.getByText(`Geral ${sufixo}`)).toHaveCount(0);
});

test("administrador e líder veem 'Gerenciar' dentro de Informativos; o membro comum não", async ({ page }) => {
  const gestao = () => page.getByRole("link", { name: "Gerenciar", exact: true });
  await entrarCom(page, adm.email);
  await page.goto("/informativos");
  await expect(gestao()).toBeVisible();
  await sairDoApp(page); // espera a saída terminar antes de entrar com outra conta (antes: clicar em "Sair" e seguir causava a falha intermitente)

  await entrarCom(page, lx.email);
  await page.goto("/informativos");
  await expect(gestao()).toBeVisible();
  await sairDoApp(page);

  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(gestao()).toHaveCount(0);
});
