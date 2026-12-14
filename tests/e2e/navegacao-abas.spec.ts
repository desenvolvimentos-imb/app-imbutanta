// Abas de seção e ações da área, em celular (specs/012, História 4).
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaComEscalaSemResposta, criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

const abas = (page: import("@playwright/test").Page, nome: RegExp) => page.getByRole("navigation", { name: nome });

test("Escalas: três abas, a atual destacada, e cada uma leva ao endereço de antes", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/minhas-escalas");
  const nav = abas(page, /Abas de Escalas/);
  await expect(nav.getByRole("link")).toHaveText([/^Minhas escalas/, /^Pedidos de troca/, /^Disponibilidade/]);
  await expect(nav.getByRole("link", { name: /^Minhas escalas/ })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: /^Pedidos de troca/ }).click();
  await expect(page).toHaveURL(/\/pedidos-de-troca$/);
  await expect(abas(page, /Abas de Escalas/).getByRole("link", { name: /^Pedidos de troca/ })).toHaveAttribute("aria-current", "page");
  await abas(page, /Abas de Escalas/).getByRole("link", { name: /^Disponibilidade/ }).click();
  await expect(page).toHaveURL(/\/disponibilidade$/);
});

test("Ministérios, Avisos e Estudos: abas com os mesmos endereços de hoje", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/meus-ministerios");
  await abas(page, /Abas de Ministérios/).getByRole("link", { name: "Todos os ministérios" }).click();
  await expect(page).toHaveURL(/\/ministerios$/);
  // 021: "Arquivados" deixou de ser aba (o controle segmentado tem no máximo 3) e virou um link no fim da lista, para o mesmo endereço.
  await page.goto("/avisos");
  await expect(page.getByRole("navigation", { name: /^Abas de Avisos/ })).toHaveCount(0); // uma aba só: nenhum controle
  await page.getByRole("link", { name: "Ver avisos arquivados" }).click();
  await expect(page).toHaveURL(/\/avisos\/arquivados$/);
  await page.goto("/estudos");
  await expect(abas(page, /Abas de Estudos/).getByRole("link")).toHaveText([/^Estudos/, /^Trilhas/, /^Meu progresso/]);
  await page.getByRole("link", { name: "Ver estudos arquivados" }).click();
  await expect(page).toHaveURL(/\/estudos\/arquivados$/);
});

test("as abas dividem a linha em partes iguais, sem rolagem lateral, e o rótulo curto mantém o nome completo", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/minhas-escalas");
  const nav = abas(page, /Abas de Escalas/);
  const caixas = await nav.getByRole("link").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
  expect(caixas).toHaveLength(3);
  expect(Math.max(...caixas) - Math.min(...caixas)).toBeLessThanOrEqual(1); // largura igual
  expect(await nav.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true); // nada escondido para rolar
  // O texto na tela é curto ("Minhas"), mas o nome acessível é o completo.
  await expect(nav.getByRole("link", { name: "Minhas escalas" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Pedidos de troca" })).toBeVisible();
  await semRolagemHorizontal(page, "Escalas, 360 px");
});

test("telas internas não mostram abas (quem orienta é o Voltar)", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/conta");
  await expect(page.getByRole("navigation", { name: /^Abas de/ })).toHaveCount(0);
});

test("indicador por aba: Minhas escalas mostra a pendência com texto para leitor de tela", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Abas");
  await entrarCom(page, pessoa.email);
  await page.goto("/pedidos-de-troca");
  await expect(abas(page, /Abas de Escalas/).getByRole("link", { name: /^Minhas escalas/ })).toContainText("1 pendência");
  await expect(abas(page, /Abas de Escalas/).getByRole("link", { name: /^Disponibilidade/ })).not.toContainText("pendência");
});

test("quem gerencia vê Novo e Gerenciar dentro de Avisos e Estudos; membro comum não", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const [area, novo] of [["avisos", "Novo aviso"], ["estudos", "Novo estudo"]] as const) {
    await page.goto(`/${area}`);
    await expect(page.getByRole("link", { name: novo })).toBeVisible();
    // 028: Estudos tem um só "Gerenciar"; as trilhas se alcançam pelo seletor dentro da gestão.
    await expect(page.getByRole("link", { name: /^Gerenciar trilhas/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Gerenciar", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${area}/gerenciar$`));
  }
});

test("no celular, Novo aviso e Novo estudo flutuam no canto, com texto, acima da barra de navegação", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const [area, novo] of [["avisos", "Novo aviso"], ["estudos", "Novo estudo"]] as const) {
    await page.goto(`/${area}`);
    const botao = page.getByRole("link", { name: novo });
    await expect(botao).toBeVisible();
    expect(await botao.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
    // Não cobre a barra de navegação: termina acima dela.
    const nav = await page.getByRole("navigation", { name: "Principal" }).boundingBox();
    const caixa = await botao.boundingBox();
    expect(caixa!.y + caixa!.height).toBeLessThanOrEqual(nav!.y + 1);
  }
});

test("membro que não lidera nada não vê Novo nem Gerenciar", async ({ page }) => {
  // Pessoa nova: o membro do seed pode ter virado líder em outros testes.
  await entrarCom(page, (await criarPessoaSemPendencias("Comum")).email);
  for (const area of ["avisos", "estudos"]) {
    await page.goto(`/${area}`);
    await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Novo (aviso|estudo)/ })).toHaveCount(0);
  }
});

test("o indicador de Escalas diminui na hora depois de responder, sem recarregar", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Atualiza");
  await entrarCom(page, pessoa.email);
  await page.goto("/minhas-escalas");
  const escalas = page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Escalas/ });
  await expect(escalas).toContainText("1 pendência");
  await page.getByRole("button", { name: /^Confirmar presença/ }).click();
  await expect(escalas).not.toContainText("pendência");
});
