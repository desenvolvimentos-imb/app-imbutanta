// 030 / T023 (COBERTURA PARCIAL): leitura da Bíblia (BLIVRE TR, ADR 0043). Cobre: /biblia exige login; pessoa aprovada, pendente e recusada abre
// o leitor com crédito e links da licença; contagem de versículos quando o corpus local está importado; referência na URL; atalho nos cascos.
// NÃO cobre (T023 segue pendente): troca de versão/livro/capítulo pela tela, tema/larguras com texto, retomada da posição (H1.3, exige aceite).
// Contas 100% FICTÍCIAS, criadas aqui. Nenhum texto bíblico é usado nem comparado.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal } from "./ajuda/navegacao";

type Situacao = "aprovado" | "pendente" | "recusado";

async function pessoa(situacao: Situacao) {
  const admin = clienteAdmin();
  const email = emailNovo(`biblia.${situacao}`);
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: SENHA,
    email_confirm: true,
    user_metadata: { ...DADOS_META, nome: `Biblia ${situacao} ${Date.now()}` },
  });
  expect(error).toBeNull();
  if (situacao !== "pendente") await admin.from("perfis").update({ situacao, papel: "membro" }).eq("id", data.user!.id);
  return { email };
}

const atalho = (page: import("@playwright/test").Page) => page.getByRole("link", { name: "Bíblia", exact: true });

test("sem login, /biblia leva à tela de entrada", async ({ page }) => {
  await page.goto("/biblia");
  await expect(page).toHaveURL(/\/entrar/);
});

// O texto da BLIVRE vive só no banco local (importado de dados-locais/, fora do Git): onde ele existe, a leitura mostra versículos; onde não, avisa.
// As asserções são estruturais (contagem, rótulos, links), nunca sobre o conteúdo do texto.
async function corpusImportado(): Promise<boolean> {
  const { count } = await clienteAdmin().from("biblia_versiculos").select("*", { count: "exact", head: true });
  return (count ?? 0) > 0;
}

for (const situacao of ["aprovado", "pendente", "recusado"] as const) {
  test(`pessoa ${situacao} abre /biblia na BLIVRE, com o crédito e os links da licença`, async ({ page }) => {
    const { email } = await pessoa(situacao);
    await entrarCom(page, email);
    await page.goto("/biblia");

    await expect(page).toHaveURL(/\/biblia$/); // nenhuma situação de conta é desviada
    await expect(page.getByRole("heading", { level: 1, name: "Bíblia" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Gênesis 1" })).toBeVisible();
    if (await corpusImportado()) {
      await expect(page.getByRole("list", { name: "Gênesis 1" }).getByRole("listitem")).toHaveCount(31);
    } else {
      await expect(page.getByText("O texto desta versão ainda não foi carregado neste ambiente.")).toBeVisible();
    }
    // Crédito CC BY 3.0 BR junto ao leitor, com links clicáveis para a fonte e a licença.
    const credito = page.locator("[data-atribuicao]");
    await expect(credito).toContainText("Diego Santos, Mario Sérgio, e Marco Teles");
    await expect(credito.getByRole("link", { name: /Creative Commons Atribuição 3.0 Brasil/ })).toHaveAttribute("href", "https://creativecommons.org/licenses/by/3.0/br/");
    await expect(credito.getByRole("link", { name: /release 2018.2.0/ })).toHaveAttribute("href", "https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0");
    await semRolagemHorizontal(page, `/biblia (${situacao})`);
  });
}

test("referência na URL abre o capítulo pedido; referência inexistente não inventa texto", async ({ page }) => {
  const { email } = await pessoa("aprovado");
  await entrarCom(page, email);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
  if (await corpusImportado()) await expect(page.getByRole("list", { name: "João 3" }).getByRole("listitem")).toHaveCount(36);
  await page.goto("/biblia?livro=joao&capitulo=99");
  await expect(page.getByText("Essa referência não está disponível.")).toBeVisible();
});

test("casco do app (aprovada): o atalho da Bíblia está no cabeçalho de /inicio e abre a leitura", async ({ page }) => {
  const { email } = await pessoa("aprovado");
  await entrarCom(page, email);
  await page.goto("/inicio");
  await expect(atalho(page)).toBeVisible();
  await atalho(page).click();
  await expect(page).toHaveURL(/\/biblia$/);
  await expect(atalho(page)).toHaveAttribute("aria-current", "page");
});

test("tela de situação (pendente e recusada): o link da Bíblia está presente e abre a leitura", async ({ page }) => {
  for (const situacao of ["pendente", "recusado"] as const) {
    const { email } = await pessoa(situacao);
    const ctx = await page.context().browser()!.newContext();
    const p = await ctx.newPage();
    await entrarCom(p, email); // a raiz encaminha para a tela da situação
    await expect(atalho(p), `tela de situação (${situacao})`).toBeVisible();
    await atalho(p).click();
    await expect(p).toHaveURL(/\/biblia$/);
    await ctx.close();
  }
});

test("casco simples (Meus dados, conta não aprovada): o atalho da Bíblia aparece e abre a leitura", async ({ page }) => {
  const { email } = await pessoa("pendente");
  await entrarCom(page, email);
  await page.goto("/meus-dados");
  await expect(atalho(page)).toBeVisible();
  await atalho(page).click();
  await expect(page).toHaveURL(/\/biblia$/);
});

// T020/T075: navegação pela tela (capítulo e livro), acessibilidade (axe) e evidência visual em duas larguras e nos dois temas. Só estrutura; nenhum texto é comparado.
test("leitor: navega por capítulo e por livro; axe e rolagem horizontal em 360, 1280 e 1920 px, claro e escuro; capturas em .context/", async ({ page }) => {
  test.setTimeout(120_000);
  const { email } = await pessoa("aprovado");
  await entrarCom(page, email);
  await page.goto("/biblia?livro=joao&capitulo=3");
  await page.getByRole("button", { name: "Agora não" }).click(); // decide o aviso de consentimento sem aceitar: nada é guardado e o leitor fica livre na captura
  await expect(page.getByRole("button", { name: "Agora não" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();

  await page.getByRole("navigation", { name: "Capítulos" }).getByRole("link", { name: "4", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "João 4" })).toBeVisible();
  await page.getByRole("link", { name: "Próximo capítulo" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "João 5" })).toBeVisible();
  await page.getByLabel("Livro").selectOption("mateus");
  await page.getByRole("button", { name: "Ir para o livro" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Mateus 1" })).toBeVisible();

  for (const [largura, altura] of [[360, 800], [1280, 900], [1920, 1000]] as const) {
    for (const tema of ["light", "dark"] as const) {
      await page.setViewportSize({ width: largura, height: altura });
      await page.goto("/biblia?livro=joao&capitulo=3");
      await expect(page.getByRole("heading", { level: 2, name: "João 3" })).toBeVisible();
      // O tema do app segue a escolha da pessoa (atributo data-tema), não o aparelho: força o escuro só na página aberta.
      await page.evaluate((t) => document.documentElement.setAttribute("data-tema", t === "dark" ? "escuro" : "claro"), tema);
      await semRolagemHorizontal(page, `/biblia ${largura}px ${tema}`);
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`), `axe ${largura}px ${tema}`).toEqual([]);
      await page.screenshot({ path: `.context/biblia-leitor-${largura}-${tema}.png`, fullPage: false });
    }
  }
});

// ---- TODO (T023 pendente; depende de corpus publicado e dos gates T004/B-01 de licença) ----
// Não afirmam cobertura: ficam como `fixme` para aparecerem no relatório como pendentes.
test.fixme("TODO T023/US1: leitura de um capítulo com versículos numerados, atribuição da versão e navegação livro/capítulo (corpus e carregador existem; falta cobrir a navegação pela tela, T020)", () => {});
test.fixme("TODO T023/US1: troca de versão mantém livro e capítulo; tema claro/escuro e larguras 360–1920 px com texto real (T020)", () => {});
test.fixme("TODO T023/H1.3: retomada da posição de leitura, só com aceite registrado em dados sintéticos (T013, T022, T064–T066)", () => {});
test.fixme("TODO T023/SC-001: atalho em telas logadas com casco próprio ou de impressão ainda não integradas (T021 segue parcial)", () => {});
