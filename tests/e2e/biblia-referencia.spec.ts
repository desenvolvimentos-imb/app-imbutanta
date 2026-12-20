// 030 (ajuste): clicar numa referência bíblica abre a JANELA (pop-up) na própria página com só o trecho citado; "Abrir na Bíblia" leva ao leitor
// com o trecho destacado e rolado à vista. Pessoa e aviso 100% FICTÍCIOS. As asserções são estruturais (contagem, números, destaque): nunca
// comparam o texto bíblico. Onde o corpus não foi importado, só confere a janela e o aviso de indisponibilidade.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarAvisoDireto } from "./ajuda/avisos";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal } from "./ajuda/navegacao";

async function corpusImportado(): Promise<boolean> {
  const { count } = await clienteAdmin().from("biblia_versiculos").select("*", { count: "exact", head: true });
  return (count ?? 0) > 0;
}

async function prepararAviso(page: Page): Promise<string> {
  const admin = clienteAdmin();
  const email = emailNovo("biblia.referencia");
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome: `Referencia ${Date.now()}` } });
  expect(error).toBeNull();
  await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", data.user!.id);
  const id = await criarAvisoDireto({
    ministerioId: null,
    titulo: "Aviso fictício de referências",
    texto: "Leia João 3:16-18 e também Rm 8.28 e Salmos 23 neste domingo.",
  });
  await entrarCom(page, email);
  return id;
}

const janela = (page: Page) => page.locator("dialog[open]");

for (const [nome, largura, altura] of [["360", 360, 780], ["1280", 1280, 800]] as const) {
  test(`pop-up da referência com só o trecho citado (${nome} px)`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: altura });
    const id = await prepararAviso(page);
    const url = `/avisos/${id}`;
    await page.goto(url);

    // Intervalo: janela com 16, 17 e 18 (3 versículos), sem sair da página.
    await page.getByRole("link", { name: "Abrir João 3.16-18" }).click();
    await expect(page).toHaveURL(new RegExp(`${url}$`));
    await expect(janela(page)).toBeVisible();
    await expect(janela(page).getByRole("link", { name: "Abrir na Bíblia" })).toHaveAttribute("href", /livro=joao&capitulo=3&versiculo=16&ate=18/);
    if (await corpusImportado()) {
      await expect(janela(page).locator("[data-trecho] li")).toHaveCount(3);
      await expect(janela(page).locator("[data-trecho] li sup").first()).toHaveText("16");
    } else {
      await expect(janela(page).getByText("Carregando o texto…").or(janela(page).getByText("Não foi possível carregar este texto."))).toBeVisible();
    }
    await page.screenshot({ path: `.context/screenshots/popup-referencia-${nome}.png` });
    await semRolagemHorizontal(page, `popup ${nome}`);

    // Esc fecha; versículo único; capítulo inteiro.
    await page.keyboard.press("Escape");
    await expect(janela(page)).toHaveCount(0);
    await page.getByRole("link", { name: "Abrir Romanos 8.28" }).click();
    if (await corpusImportado()) await expect(janela(page).locator("[data-trecho] li")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Abrir Salmos 23" }).click();
    if (await corpusImportado()) await expect(janela(page).locator("[data-trecho] li")).toHaveCount(6);
    await page.screenshot({ path: `.context/screenshots/popup-capitulo-${nome}.png` });
    await page.keyboard.press("Escape");

    // "Abrir na Bíblia": leitor com só 16–18 destacados e o primeiro à vista.
    await page.getByRole("link", { name: "Abrir João 3.16-18" }).click();
    await janela(page).getByRole("link", { name: "Abrir na Bíblia" }).click();
    await expect(page).toHaveURL(/\/biblia\?.*versiculo=16&ate=18/);
    await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
    if (await corpusImportado()) {
      await expect(page.locator("[data-em-foco='true']")).toHaveCount(3);
      await expect(page.locator("#v16")).toBeInViewport();
    }
    await page.screenshot({ path: `.context/screenshots/leitor-trecho-${nome}.png` });
  });
}
