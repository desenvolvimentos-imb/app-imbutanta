// T037 (História 2 da 007): criar, visualizar, publicar e editar informativo, no celular. Cobre o escopo certo
// para cada papel, título e texto obrigatórios, os botões de formatação, o texto malicioso colado (CS-004),
// "Visualizar" sem publicar, "editado em" e quem NÃO pode criar. Só dados fictícios (ADR 0010).
import { expect, test, type Page } from "@playwright/test";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarMinisterio, criarPessoa, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, lxy: Pessoa, ly: Pessoa, px: Pessoa, nm: Pessoa;
let X: { id: string; nome: string }, Y: { id: string; nome: string };

test.beforeAll(async () => {
  await limparInformativos();
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  lxy = await criarPessoa("Lxy", sufixo);
  ly = await criarPessoa("Ly", sufixo);
  px = await criarPessoa("Px", sufixo);
  nm = await criarPessoa("Nm", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  Y = await criarMinisterio(`Ministério Y ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(lxy.id, X.id, "lider");
  await vincular(lxy.id, Y.id, "lider");
  await vincular(ly.id, Y.id, "lider");
  await vincular(px.id, X.id, "participante");
});

const URL_EDICAO = /\/informativos\/gerenciar\/[0-9a-f-]{36}\?alerta=/;

async function preencher(page: Page, titulo: string, texto: string) {
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Texto", { exact: true }).fill(texto);
}

async function idDaEdicao(page: Page): Promise<string> {
  const m = /\/informativos\/gerenciar\/([0-9a-f-]{36})/.exec(page.url());
  if (!m) throw new Error(`URL sem id de informativo: ${page.url()}`);
  return m[1];
}

test("líder de UM ministério cria com o escopo já definido e o rascunho não aparece para o participante", async ({ page }) => {
  const titulo = `Rascunho do X ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await expect(page.getByRole("heading", { level: 1, name: "Novo informativo" })).toBeVisible();
  // escopo definido: sem lista para escolher, o nome do ministério aparece
  await expect(page.locator("select[name=escopo]")).toHaveCount(0);
  await expect(page.getByText(X.nome)).toBeVisible();

  await preencher(page, titulo, "Texto fictício do rascunho.");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  await expect(page.getByTestId("situacao-informativo")).toContainText("Rascunho");

  // a edição mostra o escopo SÓ para leitura
  await expect(page.getByTestId("escopo-leitura")).toHaveText(X.nome);
  await expect(page.locator("select[name=escopo]")).toHaveCount(0);

  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(page.getByRole("heading", { level: 1, name: "Informativos" })).toBeVisible();
  await expect(page.getByText(titulo)).toHaveCount(0);
});

test("líder de dois ministérios escolhe entre os que lidera; o administrador escolhe também o geral", async ({ page }) => {
  await entrarCom(page, lxy.email);
  await page.goto("/informativos/gerenciar/novo");
  const opcoes = await page.locator("select[name=escopo] option").allTextContents();
  expect(opcoes.map((o) => o.trim())).toEqual(expect.arrayContaining(["Escolha…", X.nome, Y.nome]));
  expect(opcoes.join("|")).not.toContain("Geral");

  await sairDoApp(page);
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar/novo");
  const todas = (await page.locator("select[name=escopo] option").allTextContents()).map((o) => o.trim());
  expect(todas).toEqual(expect.arrayContaining(["Geral (toda a igreja)", X.nome, Y.nome]));
});

test("líder de OUTRO ministério não oferece nem edita o ministério dos outros; membro comum não chega a criar", async ({ page }) => {
  // LY lidera só Y: o escopo é Y, nunca X
  await entrarCom(page, ly.email);
  await page.goto("/informativos/gerenciar/novo");
  await expect(page.getByText(Y.nome)).toBeVisible();
  await expect(page.getByText(X.nome)).toHaveCount(0);

  await sairDoApp(page);
  await entrarCom(page, nm.email);
  await page.goto("/informativos/gerenciar/novo");
  await expect(page.getByRole("heading", { level: 1, name: "Novo informativo" })).toHaveCount(0);
  await expect(page).not.toHaveURL(/gerenciar/);
});

test("título e texto em branco são recusados com mensagem clara, sem perder o que foi escrito", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await page.getByLabel("Texto", { exact: true }).fill("Só o texto está preenchido.");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Informe o título do informativo.")).toBeVisible();
  await expect(page.getByLabel("Texto", { exact: true })).toHaveValue("Só o texto está preenchido.");

  await page.getByLabel("Título", { exact: true }).fill("Só o título");
  await page.getByLabel("Texto", { exact: true }).fill("   ");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Informe o texto do informativo.")).toBeVisible();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Só o título");

  // só formatação, sem conteúdo, também vale como vazio
  await page.getByLabel("Texto", { exact: true }).fill("**  **");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Informe o texto do informativo.")).toBeVisible();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Só o título");
});

test("os botões Negrito, Lista e Link inserem as marcas", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  const texto = page.getByLabel("Texto", { exact: true });

  await texto.fill("importante");
  await texto.selectText();
  await page.getByRole("button", { name: "Negrito" }).click();
  await expect(texto).toHaveValue("**importante**");

  await texto.fill("um\ndois");
  await texto.selectText();
  await page.getByRole("button", { name: "Lista" }).click();
  await expect(texto).toHaveValue("- um\n- dois");

  await texto.fill("");
  let passo = 0;
  page.on("dialog", (d) => {
    passo += 1;
    void d.accept(passo === 1 ? "Nosso site" : "https://exemplo.com/notificacoes");
  });
  await page.getByRole("button", { name: "Link" }).click();
  await expect(texto).toHaveValue("[Nosso site](https://exemplo.com/notificacoes)");
  // o contador acompanha
  await expect(page.getByText(/\d+ de 10\.000/)).toBeVisible();
});

test("texto malicioso colado: nada é executado e as marcas somem (visualizar, leitura e edição)", async ({ page }) => {
  const titulo = `Texto perigoso ${sufixo}`;
  let dialogos = 0;
  page.on("dialog", (d) => {
    dialogos += 1;
    void d.dismiss();
  });

  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await preencher(page, titulo, "Antes <script>alert(1)</script> depois\n\n[clique](javascript:alert(1))\n\n<img src=x onerror=alert(2)>");
  await page.getByRole("button", { name: "Visualizar" }).click();
  await page.waitForURL(/\/visualizar$/);
  const id = await idDaEdicao(page);
  await expect(page.getByTestId("faixa-visualizacao")).toBeVisible();
  await expect(page.locator("main script")).toHaveCount(0);
  await expect(page.locator("main img[onerror]")).toHaveCount(0);
  await expect(page.locator("main a[href^='javascript']")).toHaveCount(0);
  const html = await page.locator("main").innerHTML();
  expect(html.toLowerCase()).not.toContain("<script");
  expect(html.toLowerCase()).not.toContain("onerror");

  // a edição guarda o texto já limpo
  await page.goto(`/informativos/gerenciar/${id}`);
  const guardado = await page.getByLabel("Texto", { exact: true }).inputValue();
  expect(guardado).not.toMatch(/<\s*script/i);
  expect(guardado).not.toMatch(/javascript:/i);
  expect(guardado).not.toMatch(/onerror/i);

  // publica e o membro lê: também nada é executado
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Informativo publicado.")).toBeVisible();
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto(`/informativos/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
  expect((await page.locator("main").innerHTML()).toLowerCase()).not.toContain("<script");
  expect(dialogos).toBe(0);
});

test("Visualizar mostra a lista e a leitura sem publicar; Publicar entrega ao membro; editar o publicado mostra 'editado em'", async ({ page }) => {
  const titulo = `Culto especial ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await preencher(page, titulo, "Texto fictício do culto especial.");
  await page.getByRole("button", { name: "Visualizar" }).click();
  await page.waitForURL(/\/visualizar$/);
  const id = await idDaEdicao(page);
  await expect(page.getByTestId("faixa-visualizacao")).toContainText("os leitores ainda não veem");
  await expect(page.getByTestId("item-visualizacao")).toContainText(titulo);
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();

  // editar o rascunho (duas vezes) NÃO mostra "editado em"
  await page.getByRole("link", { name: "Voltar a editar" }).click();
  await page.getByLabel("Título", { exact: true }).fill(`${titulo} (revisado)`);
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Informativo publicado.")).toBeVisible();
  await expect(page.getByTestId("situacao-informativo")).toContainText("Publicado");

  // o membro vê na lista e abre; sem "editado em"
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: new RegExp(`${titulo} \\(revisado\\)`) })).toBeVisible();
  await page.goto(`/informativos/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: `${titulo} (revisado)` })).toBeVisible();
  await expect(page.getByText(/Editado em/)).toHaveCount(0);

  // o líder edita o publicado: agora aparece "Editado em"
  await sairDoApp(page);
  await entrarCom(page, lx.email);
  await page.goto(`/informativos/gerenciar/${id}`);
  await page.getByLabel("Título", { exact: true }).fill(`${titulo} (corrigido)`);
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto(`/informativos/${id}`);
  await expect(page.getByText(/Editado em/)).toBeVisible();
});

test("líder de outro ministério e membro comum não abrem a edição de informativo de X", async ({ page }) => {
  const titulo = `Só do X ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await preencher(page, titulo, "Texto fictício.");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  const id = await idDaEdicao(page);
  await sairDoApp(page);

  for (const pessoa of [ly, nm]) {
    await entrarCom(page, pessoa.email);
    await page.goto(`/informativos/gerenciar/${id}`);
    await expect(page.getByText(titulo)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Salvar|Publicar/ })).toHaveCount(0);
    await sairDoApp(page);
  }
});
