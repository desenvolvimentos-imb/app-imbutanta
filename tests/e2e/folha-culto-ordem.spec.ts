import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { emailFolha, idFolha, prepararFolhasE2e, senhaFolha, sqlFolhaLocal } from "./apoio/folha-culto";

const culto = idFolha(51);
const endereco = `/agenda/${culto}/folha`;
const conflito = "A ordem foi alterada por outra pessoa. Recarregue para ver a versão atual.";
const aviso = "Esta ordem está publicada: salvar já vale para todos";
const momento = (page: Page, numero: number) => page.getByRole("group", { name: `Momento ${numero}`, exact: true });
const titulo = (page: Page, numero: number) => momento(page, numero).getByLabel("Título");
const ordem = (page: Page) => page.getByRole("region", { name: "Ordem do culto", exact: true });
let massa: ReturnType<typeof prepararFolhasE2e> | undefined;

test.beforeEach(() => { massa = prepararFolhasE2e(); });
test.afterEach(() => { massa?.limpar(); massa = undefined; });

async function editar(page: Page) {
  await page.getByRole("button", { name: "Editar ordem" }).click();
}

async function abrirComo(page: Page, pessoa: number) {
  await entrarCom(page, emailFolha(pessoa), senhaFolha);
  await page.goto(endereco);
}

test("copia, monta e publica a ordem para quem está escalado", async ({ page, browser }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await abrirComo(page, 9);
  await editar(page);
  await expect(page.getByText(aviso)).toBeVisible();
  await expect(page.getByText(/só o nome.*telefone.*e-mail.*dados sensíveis/i)).toBeVisible();
  await expect(page.getByText(/o responsável aparece para quem está escalado/i)).toBeVisible();

  await page.getByRole("button", { name: "Copiar de outro culto" }).click();
  await page.getByLabel("Culto de origem").selectOption(idFolha(54));
  await page.getByRole("button", { name: "Copiar", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar substituição" }).click();
  await expect(titulo(page, 1)).toHaveValue("Momento anterior 1");
  await expect(page.getByText(aviso)).toHaveCount(0);

  await titulo(page, 1).fill("Leitura de João 3:16");
  await momento(page, 1).getByLabel("Pessoa escalada").selectOption(idFolha(2));
  await titulo(page, 2).fill("Meditação sobre João 99:1");
  await momento(page, 2).getByLabel("Nome do responsável").fill("Pessoa convidada");
  await page.getByRole("button", { name: "Adicionar momento" }).click();
  await titulo(page, 9).fill("Oração final");
  await momento(page, 9).getByRole("button", { name: "Mover para cima" }).press("Enter");
  await expect(titulo(page, 8)).toHaveValue("Oração final");
  await momento(page, 9).getByRole("button", { name: "Remover", exact: true }).click();
  await momento(page, 9).getByRole("button", { name: "Confirmar remoção" }).click();
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(ordem(page).getByText("Oração final", { exact: true })).toBeVisible();

  const contexto = await browser.newContext();
  try {
    const leitor = await contexto.newPage();
    await abrirComo(leitor, 1);
    await expect(leitor.getByText("A ordem do culto ainda não foi publicada")).toBeVisible();
    await expect(leitor.getByRole("button", { name: "Editar ordem" })).toHaveCount(0);
    await expect(leitor.getByText("Leitura de João 3:16")).toHaveCount(0);

    await page.getByRole("button", { name: "Publicar", exact: true }).click();
    await expect(page.getByText(aviso)).toBeVisible();
    await leitor.reload();
    await expect(ordem(leitor).getByRole("link", { name: "Abrir João 3.16" })).toBeVisible();
    const meditacao = ordem(leitor).getByRole("heading", { name: "Meditação sobre João 99:1", exact: true });
    await expect(meditacao).toBeVisible();
    await expect(meditacao.getByRole("link")).toHaveCount(0);
    await expect(ordem(leitor).getByText("Pessoa convidada")).toBeVisible();

    // A vaga muda depois de abrir a edição. O servidor deve recusar a nova seleção.
    sqlFolhaLocal(`delete from public.vagas_escala where id = '${idFolha(72)}';`);
    await momento(page, 3).getByLabel("Pessoa escalada").selectOption(idFolha(2));
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByRole("region", { name: "Administração da ordem" }).getByRole("alert")).toHaveText("Escolha uma pessoa escalada neste culto ou digite um nome.");

    await page.reload();
    await editar(page);
    await expect(momento(page, 1).getByRole("option", { name: /Pessoa 02.*não está mais escalada/ })).toBeAttached();
    await expect(momento(page, 1).getByLabel("Pessoa escalada")).toHaveValue(idFolha(2));
    await expect(momento(page, 3).getByRole("option", { name: /Pessoa 02/ })).toHaveCount(0);
    await titulo(page, 2).fill("Meditação atualizada");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(ordem(page).getByText("Meditação atualizada")).toBeVisible();
    expect(sqlFolhaLocal(`
      select responsavel_perfil_id from public.momentos_culto where ocorrencia_id = '${culto}' and posicao = 1
    `)).toBe(idFolha(2));
    await leitor.reload();
    await expect(ordem(leitor).getByText("Meditação atualizada")).toBeVisible();
    await expect(ordem(leitor).getByText("Pessoa 02", { exact: true })).toBeVisible();

    await titulo(page, 2).fill("Rascunho antes de despublicar");
    await page.getByRole("button", { name: "Despublicar", exact: true }).click();
    await expect(page.getByRole("button", { name: "Publicar", exact: true })).toBeVisible();
    await expect(titulo(page, 2)).toHaveValue("Rascunho antes de despublicar");
    await leitor.reload();
    await expect(leitor.getByText("A ordem do culto ainda não foi publicada")).toBeVisible();
    await expect(leitor.getByText("Meditação atualizada")).toHaveCount(0);
  } finally {
    await contexto.close();
  }
});

test("preserva o digitado e invalida a confirmação de cópia se o destino mudar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrirComo(page, 9);
  await editar(page);
  const acessibilidade = await new AxeBuilder({ page })
    .include('section[aria-label="Administração da ordem"]')
    .withRules(["label-content-name-mismatch"])
    .analyze();
  expect(acessibilidade.violations).toEqual([]);
  await titulo(page, 1).fill("Texto que quero conservar");
  await page.getByRole("button", { name: "Copiar de outro culto" }).click();
  await page.getByLabel("Culto de origem").selectOption(idFolha(54));
  await page.getByRole("button", { name: "Copiar", exact: true }).click();
  await expect(page.getByRole("button", { name: "Confirmar substituição" })).toBeVisible();

  const outraAba = await page.context().newPage();
  await outraAba.goto(endereco);
  await editar(outraAba);
  await titulo(outraAba, 1).fill("Texto salvo em outra aba");
  await outraAba.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(ordem(outraAba).getByText("Texto salvo em outra aba")).toBeVisible();
  await outraAba.close();

  await page.getByRole("button", { name: "Confirmar substituição" }).click();
  await expect(page.getByRole("region", { name: "Administração da ordem" }).getByRole("alert")).toHaveText(conflito);
  await expect(titulo(page, 1)).toHaveValue("Texto que quero conservar");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByRole("region", { name: "Administração da ordem" }).getByRole("alert")).toHaveText(conflito);
  await expect(titulo(page, 1)).toHaveValue("Texto que quero conservar");
});

test("renderiza referências com o catálogo do build @catalogo-folha", async ({ page }) => {
  const estado = process.env.FOLHA_CATALOGO_E2E;
  test.skip(!estado, "Requer um build de teste com catálogo controlado.");
  sqlFolhaLocal(`update public.momentos_culto set titulo = 'João 3:17'
    where ocorrencia_id = '${culto}' and posicao = 1;`);
  await abrirComo(page, 1);
  await expect(ordem(page).getByRole("heading", { name: "João 3:17" })).toBeVisible();
  await expect(ordem(page).getByRole("link", { name: "Abrir João 3.17" })).toHaveCount(0);
  const referencia = ordem(page).getByRole("link", { name: "Abrir João 3.16" });
  if (estado === "publicado") {
    await expect(referencia.first()).toHaveAttribute("href", /\/biblia\?./);
  } else {
    await expect(referencia).toHaveCount(0);
  }
  await expect(ordem(page).getByText("Leitura: João 3:16").first()).toBeVisible();
});
