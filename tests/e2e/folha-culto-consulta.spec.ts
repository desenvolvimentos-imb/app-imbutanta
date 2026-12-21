import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { emailFolha, idFolha, prepararFolhasE2e, senhaFolha, sqlFolhaLocal } from "./apoio/folha-culto";

let massa: ReturnType<typeof prepararFolhasE2e> | undefined;
test.beforeEach(() => { massa = prepararFolhasE2e("vazio"); });
test.afterEach(() => { massa?.limpar(); massa = undefined; });

test("abre a folha do próximo culto em até três toques pelas escalas e pela Agenda", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await entrarCom(page, emailFolha(1), senhaFolha);
  const folha = `/agenda/${idFolha(51)}/folha`;

  await page.getByRole("link", { name: /escalas esperando sua resposta/ }).click();
  const escala = page.getByRole("listitem").filter({ hasText: "Escala fictícia 61" });
  await escala.getByRole("link", { name: "Ver folha do culto" }).click();
  await expect(page).toHaveURL(folha);

  const ordem = page.getByRole("region", { name: "Ordem do culto" });
  const escalas = page.getByRole("region", { name: "Escalas do culto" });
  await expect(ordem.getByText("Momento fictício 1", { exact: true })).toBeVisible();
  await expect(ordem.getByText("Leitura: João 3:16").first()).toBeVisible();
  await expect(ordem.getByRole("link", { name: "Abrir João 3.16" }).first()).toBeVisible();
  await expect(escalas.getByText("Ministério Folha A").first()).toBeVisible();
  await expect(escalas.getByText("Ministério Folha B")).toBeVisible();
  const caixaOrdem = (await ordem.boundingBox())!;
  const caixaEscalas = (await escalas.boundingBox())!;
  expect(caixaEscalas.y).toBeGreaterThanOrEqual(caixaOrdem.y + caixaOrdem.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  await page.goto("/inicio");
  const agenda = page.getByRole("region", { name: "Próximos eventos" });
  await agenda.getByRole("link", { name: "Ver agenda" }).click();
  await expect(page).toHaveURL("/agenda");
  await page.locator(`a[href="/agenda/${idFolha(51)}"]`).click();
  await expect(page).toHaveURL(`/agenda/${idFolha(51)}`);
  await page.getByRole("link", { name: "Ver folha do culto" }).click();
  await expect(page).toHaveURL(folha);

  sqlFolhaLocal(`update public.momentos_culto set titulo = 'Momento atualizado' where ocorrencia_id = '${idFolha(51)}' and posicao = 1;
    update public.ordens_culto set versao = versao + 1 where ocorrencia_id = '${idFolha(51)}';`);
  await page.goto(`/ministerios/${idFolha(21)}/escalas/${idFolha(61)}`);
  await page.getByRole("link", { name: "Ver folha do culto" }).click();
  await expect(page).toHaveURL(folha);
  await expect(ordem.getByText("Momento atualizado")).toBeVisible();
});

test("mostra o aviso quando a ordem ainda está em edição", async ({ page }) => {
  await entrarCom(page, emailFolha(3), senhaFolha);
  await page.goto(`/agenda/${idFolha(52)}/folha`);
  await expect(page.getByText("A ordem do culto ainda não foi publicada")).toBeVisible();
  await expect(page.getByText("Momento fictício 1", { exact: true })).toHaveCount(0);
});
