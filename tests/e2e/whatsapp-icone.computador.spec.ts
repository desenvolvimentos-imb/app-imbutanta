// 028 (história 4, RF-009 e RF-010): nas tabelas do computador (Equipe e Usuários) o contato por WhatsApp é só um ícone discreto ao lado do
// telefone, com alvo de 44 px e nome acessível com o nome da pessoa; sem telefone não há ícone. No celular e no painel da pessoa o botão
// com texto continua. Só pessoas fictícias (do seed e criadas aqui).
import { expect, test, type Page } from "@playwright/test";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { abrirFolhaDe, abrirSecao, buscarUsuario, linhaDe } from "./ajuda/listas";
import { entrarCom } from "./ajuda/login";

const ID_IARA = "11111111-1111-1111-1111-111111111106"; // "Iara Incompleta" (seed): aprovada, sem telefone
const TELEFONE = /\(\d\d\) 9\d{4}-\d{4}/;
const nomeDoLink = (nome: string) => `Abrir conversa no WhatsApp com ${nome}`;

/** Ministério de teste com duas pessoas que têm telefone e a Iara (sem telefone), liderado por Lucas. */
async function equipeComESemTelefone() {
  const c = await criarLouvorDeTeste(2);
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_IARA, papel: "participante" });
  return { ...c, comTelefone: c.pessoas[0].nome, semTelefone: "Iara Incompleta" };
}

/** O botão com texto, dentro do painel da pessoa aberto: telefone escrito e "Abrir conversa no WhatsApp" visível. */
async function conferirBotaoNoPainel(page: Page, nome: string, ehEquipe: boolean) {
  const painel = await abrirFolhaDe(page, nome);
  if (ehEquipe) await abrirSecao(painel, "Papel e contato");
  const botao = painel.getByRole("link", { name: nomeDoLink(nome) });
  await expect(botao).toBeVisible();
  await expect(botao).toContainText("Abrir conversa no WhatsApp");
  await expect(painel.getByText(TELEFONE)).toBeVisible();
  await page.keyboard.press("Escape");
}

test("Equipe, computador: ícone ao lado do telefone, de 44 px, sem texto; sem telefone, sem ícone", async ({ page }) => {
  const c = await equipeComESemTelefone();
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);

  const linha = linhaDe(page, c.comTelefone);
  const icone = linha.getByRole("link", { name: nomeDoLink(c.comTelefone) });
  await expect(icone).toBeVisible();
  await expect(icone).not.toContainText("Abrir conversa"); // o texto só existe como nome acessível
  await expect(icone.locator("svg")).toHaveCount(1);
  await expect(linha.getByText("Abrir conversa no WhatsApp", { exact: true })).toHaveCount(0);
  const caixa = (await icone.boundingBox())!;
  expect(caixa.width).toBeGreaterThanOrEqual(44);
  expect(caixa.height).toBeGreaterThanOrEqual(44);

  // O ícone fica ao lado do telefone, na mesma linha.
  const telefone = (await linha.getByText(TELEFONE).boundingBox())!;
  expect(caixa.x, "o ícone vem depois do número").toBeGreaterThanOrEqual(telefone.x + telefone.width - 1);
  expect(Math.abs(caixa.y + caixa.height / 2 - (telefone.y + telefone.height / 2)), "mesma linha").toBeLessThanOrEqual(caixa.height / 2);

  // Sem telefone, nada de ícone.
  await expect(linhaDe(page, c.semTelefone)).toBeVisible();
  await expect(linhaDe(page, c.semTelefone).getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);

  // No painel da pessoa o botão com texto continua.
  await conferirBotaoNoPainel(page, c.comTelefone, true);
});

test("Usuários, computador: ícone na coluna Telefone; sem telefone, sem ícone; painel com o botão com texto", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");

  await buscarUsuario(page, "Marta Membro");
  const linha = linhaDe(page, "Marta Membro");
  const icone = linha.getByRole("link", { name: nomeDoLink("Marta Membro") });
  await expect(icone).toBeVisible();
  await expect(icone).not.toContainText("Abrir conversa");
  const caixa = (await icone.boundingBox())!;
  expect(caixa.width).toBeGreaterThanOrEqual(44);
  expect(caixa.height).toBeGreaterThanOrEqual(44);
  await expect(linha.getByText(TELEFONE)).toBeVisible();

  await buscarUsuario(page, "Iara Incompleta");
  const semTelefone = linhaDe(page, "Iara Incompleta");
  await expect(semTelefone).toBeVisible();
  await expect(semTelefone.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);

  await buscarUsuario(page, "Marta Membro");
  await conferirBotaoNoPainel(page, "Marta Membro", false);
});

test("celular: a lista não tem o ícone; o botão com texto fica no painel da pessoa (Equipe e Usuários)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const c = await equipeComESemTelefone();
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);
  await expect(page.getByRole("button", { name: `Ações de ${c.comTelefone}` })).toBeVisible();
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0); // a linha compacta não mostra contato
  await conferirBotaoNoPainel(page, c.comTelefone, true);

  await page.context().clearCookies();
  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  await buscarUsuario(page, "Marta Membro");
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toHaveCount(0);
  await conferirBotaoNoPainel(page, "Marta Membro", false);
});
