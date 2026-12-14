// 028, história 8: um só "Gerenciar" em Estudos. O botão "Gerenciar trilhas" saiu da área; as duas gestões (estudos e trilhas) se
// alternam pelo seletor "Gerenciar" (Estudos | Trilhas) no topo de cada uma. O quiz continua dentro de cada estudo. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { limparTrilhas } from "./ajuda/trilhas";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparTrilhas();
  await limparEstudos();
  m = await montarMatrizEstudos();
});
test.afterAll(limparTrilhas);

const seletor = (page: Page) => page.getByRole("navigation", { name: "Gerenciar", exact: true });

test("em /estudos há um só link 'Gerenciar' e nenhum 'Gerenciar trilhas'", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/estudos");
  await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Gerenciar trilhas/ })).toHaveCount(0);
});

test("o seletor Estudos | Trilhas aparece nas duas gestões com a opção atual marcada, e trocar leva à outra tela", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/estudos");
  await page.getByRole("link", { name: "Gerenciar", exact: true }).click();

  await expect(page).toHaveURL(/\/estudos\/gerenciar$/);
  await expect(page.getByRole("heading", { level: 1, name: "Gerenciar estudos" })).toBeVisible();
  await expect(seletor(page).getByRole("link")).toHaveText(["Estudos", "Trilhas"]);
  await expect(seletor(page).getByRole("link", { name: "Estudos" })).toHaveAttribute("aria-current", "page");
  await expect(seletor(page).getByRole("link", { name: "Trilhas" })).not.toHaveAttribute("aria-current", "page");

  await seletor(page).getByRole("link", { name: "Trilhas" }).click();
  await expect(page).toHaveURL(/\/estudos\/trilhas\/gerenciar$/);
  await expect(page.getByRole("heading", { level: 1, name: "Gerenciar trilhas" })).toBeVisible();
  await expect(seletor(page).getByRole("link", { name: "Trilhas" })).toHaveAttribute("aria-current", "page");
  await expect(seletor(page).getByRole("link", { name: "Estudos" })).not.toHaveAttribute("aria-current", "page");

  await seletor(page).getByRole("link", { name: "Estudos" }).click();
  await expect(page).toHaveURL(/\/estudos\/gerenciar$/);
  await expect(page.getByRole("heading", { level: 1, name: "Gerenciar estudos" })).toBeVisible();
});

test("o quiz continua dentro de cada estudo, na tela de gestão do estudo", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto(`/estudos/gerenciar/${m.estudos.G2}`);
  const cartao = page.getByTestId("cartao-quiz");
  await expect(cartao).toBeVisible();
  await expect(cartao.getByRole("link", { name: /^(Adicionar|Editar) quiz$/ })).toBeVisible();
});

test("quem não gere não vê 'Gerenciar' em Estudos", async ({ page }) => {
  await entrarCom(page, (await criarPessoaSemPendencias("SemGestao")).email);
  await page.goto("/estudos");
  await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Gerenciar trilhas/ })).toHaveCount(0);
});
