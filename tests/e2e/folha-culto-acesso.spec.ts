import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { emailFolha, idFolha, prepararFolhasE2e, senhaFolha } from "./apoio/folha-culto";

let massa: ReturnType<typeof prepararFolhasE2e> | undefined;
test.beforeAll(() => { massa = prepararFolhasE2e("vazio"); });
test.afterAll(() => { massa?.limpar(); });

const folha = (id: string) => `/agenda/${id}/folha`;

const casosNegados = [
  { rotulo: "membro sem vaga", pessoa: 4, id: idFolha(51) },
  { rotulo: "líder sem vaga", pessoa: 10, id: idFolha(51) },
  { rotulo: "vaga só em rascunho", pessoa: 5, id: idFolha(51) },
  { rotulo: "vaga só em outro culto", pessoa: 3, id: idFolha(51) },
  { rotulo: "UUID inexistente", pessoa: 9, id: idFolha(999) },
  { rotulo: "id malformado", pessoa: 9, id: "id-invalido" },
];

for (const { rotulo, pessoa, id } of casosNegados) {
  test(`mostra a mesma indisponibilidade com 404 para ${rotulo}`, async ({ page }) => {
    await entrarCom(page, emailFolha(pessoa), senhaFolha);
    const resposta = await page.goto(folha(id));
    expect(resposta?.status()).toBe(404);
    const indisponivel = page.getByRole("region", { name: "Folha do culto indisponível" });
    await expect(indisponivel).toHaveText(
      "Folha do culto indisponível" +
      "Esta folha aparece só para quem está escalado neste culto e para a administração. Se você acha que deveria vê-la, fale com o líder do seu ministério." +
      "Voltar para Minhas escalas",
    );
    await expect(indisponivel.getByRole("link")).toHaveAttribute("href", "/minhas-escalas");
  });
}

for (const { pessoa, rotulo } of [{ pessoa: 6, rotulo: "escalada que recusou" }, { pessoa: 9, rotulo: "administrador sem vaga" }]) {
  test(`abre a folha para ${rotulo}`, async ({ page }) => {
    await entrarCom(page, emailFolha(pessoa), senhaFolha);
    expect((await page.goto(folha(idFolha(51))))?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Culto semanal" })).toBeVisible();
  });
}

test("a pessoa escalada abre o culto restrito pela escala e por Minhas escalas", async ({ page }) => {
  await entrarCom(page, emailFolha(1), senhaFolha);
  const id = idFolha(53);
  expect((await page.goto(`/agenda/${id}`))?.status()).toBe(404);

  await page.goto("/minhas-escalas");
  const escala = page.getByRole("listitem").filter({ hasText: "Escala fictícia 66" });
  await escala.getByRole("link", { name: "Ver folha do culto" }).click();
  await expect(page).toHaveURL(folha(id));
  await expect(page.getByRole("heading", { name: "Culto restrito" })).toBeVisible();

  await page.goto("/minhas-escalas");
  await escala.getByRole("link", { name: /Escala fictícia 66/ }).click();
  await expect(page).toHaveURL(`/ministerios/${idFolha(21)}/escalas/${idFolha(66)}`);
  await page.getByRole("link", { name: "Ver folha do culto" }).click();
  await expect(page).toHaveURL(folha(id));
  await expect(page.getByRole("heading", { name: "Culto restrito" })).toBeVisible();
});
