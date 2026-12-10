// T039 (História 2 da 010): criar, visualizar, publicar e editar estudo, no celular, só com blocos de texto. Cobre o escopo certo
// por papel, campos obrigatórios com mensagem junto do campo, os cinco botões de formatação, subir/descer/remover, texto
// malicioso inerte, a prévia, "editado em", a falha de salvamento sem perder nada e o aviso ao sair. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, lxy: Pessoa, ly: Pessoa, px: Pessoa, nm: Pessoa;
let X: { id: string; nome: string }, Y: { id: string; nome: string };

test.beforeAll(async () => {
  await limparEstudos();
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

const URL_EDICAO = /\/estudos\/gerenciar\/[0-9a-f-]{36}(\?|$)/;
const salvar = (page: Page) => page.getByRole("button", { name: "Salvar", exact: true });

async function preencher(page: Page, titulo: string, resumo: string, texto?: string) {
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Resumo", { exact: true }).fill(resumo);
  if (texto !== undefined) {
    await page.getByRole("button", { name: "Adicionar texto" }).click();
    await page.getByLabel("Texto do bloco 1", { exact: true }).fill(texto);
  }
}

// O botão "N" do Next em desenvolvimento cobre o canto da barra de baixo e rouba o toque: o clique é disparado no próprio link.
// 021: com a barra de ação do formulário na tela, a navegação inferior some no celular (por CSS), então o link é achado pelo endereço,
// não pelo papel acessível (que ignora o que está oculto). O clique disparado no evento é o mesmo que o aviso de saída intercepta.
const linkInicio = (page: Page) => page.locator('a[href="/inicio"]').first();

const idDoEstudo = (page: Page) => {
  const m = /\/estudos\/gerenciar\/([0-9a-f-]{36})/.exec(page.url());
  if (!m) throw new Error(`URL sem id de estudo: ${page.url()}`);
  return m[1];
};

test("líder de UM ministério cria com o escopo já definido; o lembrete de privacidade aparece; Salvar começa desabilitado", async ({ page }) => {
  const titulo = `Rascunho do X ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  await expect(page.getByRole("heading", { level: 1, name: "Novo estudo" })).toBeVisible();
  await expect(page.locator("select")).toHaveCount(0); // escopo definido: sem lista
  await expect(page.getByText(X.nome)).toBeVisible();
  await expect(page.getByTestId("lembrete-privacidade")).toContainText("Não escreva dados pessoais de membros");
  await expect(salvar(page)).toBeDisabled();

  await preencher(page, titulo, "Resumo fictício.", "Texto fictício do rascunho.");
  await expect(salvar(page)).toBeEnabled();
  await salvar(page).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByText("Estudo salvo.", { exact: true })).toBeVisible();
  await expect(page.getByTestId("situacao-estudo")).toContainText("Rascunho");
  // edição: escopo SÓ leitura, campos preenchidos e Salvar desabilitado de novo
  await expect(page.getByTestId("escopo-leitura")).toHaveText(X.nome);
  await expect(page.locator("select")).toHaveCount(0);
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(titulo);
  await expect(page.getByLabel("Texto do bloco 1", { exact: true })).toHaveValue("Texto fictício do rascunho.");
  await expect(salvar(page)).toBeDisabled();

  // o participante não vê rascunho
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/estudos");
  await expect(page.getByRole("heading", { level: 1, name: "Estudos" })).toBeVisible();
  await expect(page.getByText(titulo)).toHaveCount(0);
});

test("líder de dois ministérios escolhe entre os que lidera; o administrador escolhe também 'Da igreja'", async ({ page }) => {
  await entrarCom(page, lxy.email);
  await page.goto("/estudos/gerenciar/novo");
  const opcoes = (await page.locator("select#escopo option").allTextContents()).map((o) => o.trim());
  expect(opcoes).toEqual(expect.arrayContaining(["Escolha…", X.nome, Y.nome]));
  expect(opcoes.join("|")).not.toContain("Da igreja");

  await sairDoApp(page);
  await entrarCom(page, adm.email);
  await page.goto("/estudos/gerenciar/novo");
  const todas = (await page.locator("select#escopo option").allTextContents()).map((o) => o.trim());
  expect(todas).toEqual(expect.arrayContaining(["Da igreja (todos)", X.nome, Y.nome]));
});

test("quem lidera só Y não oferece X; membro comum não chega a criar", async ({ page }) => {
  await entrarCom(page, ly.email);
  await page.goto("/estudos/gerenciar/novo");
  await expect(page.getByText(Y.nome)).toBeVisible();
  await expect(page.getByText(X.nome)).toHaveCount(0);

  await sairDoApp(page);
  await entrarCom(page, nm.email);
  await page.goto("/estudos/gerenciar/novo");
  await expect(page.getByRole("heading", { level: 1, name: "Novo estudo" })).toHaveCount(0);
  await expect(page).not.toHaveURL(/gerenciar/);
});

test("título, resumo e bloco de texto vazios são recusados com mensagem junto do campo, sem perder o que foi escrito", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  // só o resumo
  await page.getByLabel("Resumo", { exact: true }).fill("Só o resumo está preenchido.");
  await page.getByRole("button", { name: "Salvar e publicar" }).click();
  await expect(page.locator("#titulo-erro")).toBeVisible();
  await expect(page.getByLabel("Resumo", { exact: true })).toHaveValue("Só o resumo está preenchido.");

  // título sim, resumo não
  await page.getByLabel("Título", { exact: true }).fill("Só o título");
  await page.getByLabel("Resumo", { exact: true }).fill("   ");
  await page.getByRole("button", { name: "Salvar e publicar" }).click();
  await expect(page.locator("#resumo-erro")).toBeVisible();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Só o título");

  // bloco de texto vazio: indica QUAL
  await page.getByLabel("Resumo", { exact: true }).fill("Resumo.");
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  await page.getByLabel("Texto do bloco 1", { exact: true }).fill("Primeiro bloco com conteúdo.");
  await page.getByRole("button", { name: "Salvar e publicar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Bloco 2" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Bloco 2" })).toContainText("Bloco 2");
  await expect(page.getByLabel("Texto do bloco 1", { exact: true })).toHaveValue("Primeiro bloco com conteúdo.");
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Só o título");
  await expect(page).toHaveURL(/\/estudos\/gerenciar\/novo/);
});

test("os botões Título, Negrito, Itálico, Lista e Link inserem as marcas", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  const texto = page.getByLabel("Texto do bloco 1", { exact: true });

  await texto.fill("Introdução");
  await texto.click();
  await page.getByRole("button", { name: "Título" }).click();
  await expect(texto).toHaveValue(/^## Introdução/);

  await texto.fill("importante");
  await texto.selectText();
  await page.getByRole("button", { name: "Negrito" }).click();
  await expect(texto).toHaveValue("**importante**");

  await texto.fill("ênfase");
  await texto.selectText();
  await page.getByRole("button", { name: "Itálico" }).click();
  await expect(texto).toHaveValue("*ênfase*");

  await texto.fill("um\ndois");
  await texto.selectText();
  await page.getByRole("button", { name: "Lista" }).click();
  await expect(texto).toHaveValue("- um\n- dois");

  await texto.fill("");
  let passo = 0;
  page.on("dialog", (d) => {
    passo += 1;
    void d.accept(passo === 1 ? "Nosso site" : "https://exemplo.com/estudos");
  });
  await page.getByRole("button", { name: "Link" }).click();
  await expect(texto).toHaveValue("[Nosso site](https://exemplo.com/estudos)");
  // o botão Título não existe no formulário de informativos (continua desligado por padrão)
  await page.goto("/informativos/gerenciar/novo");
  await expect(page.getByRole("button", { name: "Título" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Itálico" })).toHaveCount(0);
});

test("Subir e Descer trocam os blocos (o primeiro não sobe, o último não desce) e Remover pede confirmação", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  for (const t of ["Alfa", "Beta", "Gama"]) {
    await page.getByRole("button", { name: "Adicionar texto" }).click();
    await page.getByLabel(`Texto do bloco ${(await page.getByTestId("bloco-editor").count())}`, { exact: true }).fill(t);
  }
  const valores = async () => page.getByTestId("bloco-editor").locator("textarea").evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value));
  expect(await valores()).toEqual(["Alfa", "Beta", "Gama"]);

  await expect(page.getByRole("button", { name: "Subir bloco 1, texto" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Descer bloco 3, texto" })).toBeDisabled();

  await page.getByRole("button", { name: "Subir bloco 2, texto" }).click();
  expect(await valores()).toEqual(["Beta", "Alfa", "Gama"]);
  await page.getByRole("button", { name: "Descer bloco 2, texto" }).click();
  expect(await valores()).toEqual(["Beta", "Gama", "Alfa"]);

  // remover pede confirmação; cancelar mantém
  await page.getByRole("button", { name: "Remover bloco 2, texto" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Remover o bloco 2");
  await page.getByRole("button", { name: "Cancelar" }).click();
  expect(await valores()).toEqual(["Beta", "Gama", "Alfa"]);
  await page.getByRole("button", { name: "Remover bloco 2, texto" }).click();
  await page.getByRole("button", { name: "Confirmar remoção" }).click();
  expect(await valores()).toEqual(["Beta", "Alfa"]);
});

test("script colado fica inerte na prévia e na leitura; Salvar e ver a prévia mostra item e página com a faixa", async ({ page }) => {
  const titulo = `Prévia ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  await preencher(page, titulo, "Resumo da prévia.", "Texto seguro <script>window.__invadido = 1</script> e <img src=x onerror=\"window.__invadido=2\"> fim.");
  await page.getByRole("button", { name: "Salvar e ver a prévia" }).click();
  await page.waitForURL(/\/estudos\/gerenciar\/[0-9a-f-]{36}\/visualizar/);
  await expect(page.getByTestId("faixa-previa")).toContainText("os leitores ainda não veem");
  await expect(page.getByTestId("item-visualizacao")).toContainText(titulo);
  await expect(page.getByTestId("item-visualizacao")).toContainText(X.nome);
  const artigo = page.locator("article");
  await expect(artigo).toContainText("Texto seguro");
  await expect(artigo.locator("script, img[onerror]")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __invadido?: number }).__invadido)).toBeUndefined();
  await page.getByRole("link", { name: "Voltar a editar" }).click();
  await expect(page).toHaveURL(URL_EDICAO);
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(titulo);
});

test("Salvar e publicar faz o estudo aparecer a um membro; publicar um rascunho que nunca foi publicado não mostra 'editado em', mas editar depois mostra", async ({ page }) => {
  const titulo = `Publicado ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  await preencher(page, titulo, "Resumo publicado.", "Texto do estudo publicado.");
  await page.getByRole("button", { name: "Salvar e publicar" }).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByText("Estudo publicado.", { exact: true })).toBeVisible();
  await expect(page.getByTestId("situacao-estudo")).toContainText("Publicado");
  const id = idDoEstudo(page);
  // publicado: não há mais "Salvar e publicar"
  await expect(page.getByRole("button", { name: "Salvar e publicar" })).toHaveCount(0);

  await page.goto(`/estudos/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
  await expect(page.getByText(/Editado em/)).toHaveCount(0);

  // editar o publicado: o conteúdo muda para os leitores e passa a mostrar "editado em"
  await page.goto(`/estudos/gerenciar/${id}`);
  await page.getByLabel("Texto do bloco 1", { exact: true }).fill("Texto do estudo, já corrigido.");
  await salvar(page).click();
  await expect(page.getByText("Estudo salvo.", { exact: true })).toBeVisible();
  await expect(salvar(page)).toBeDisabled();

  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/estudos");
  await expect(page.getByRole("link", { name: new RegExp(titulo) })).toBeVisible();
  await page.goto(`/estudos/${id}`);
  await expect(page.getByText("Texto do estudo, já corrigido.")).toBeVisible();
  await expect(page.getByText(/Editado em/)).toBeVisible();
});

test("falha ao salvar mantém título, resumo e blocos na tela, com a mensagem de sem conexão; tentar de novo funciona", async ({ page }) => {
  const titulo = `Falha ${sufixo}`;
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  await preencher(page, titulo, "Resumo da falha.", "Texto que não pode se perder.");

  let derrubar = true;
  await page.route("**/estudos/gerenciar/novo", async (rota) => {
    if (derrubar && rota.request().method() === "POST") await rota.abort("internetdisconnected");
    else await rota.continue();
  });
  await salvar(page).click();
  await expect(page.getByRole("alert").filter({ hasText: "Sem conexão" })).toContainText("Seu texto e seus blocos continuam aqui.");
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(titulo);
  await expect(page.getByLabel("Resumo", { exact: true })).toHaveValue("Resumo da falha.");
  await expect(page.getByLabel("Texto do bloco 1", { exact: true })).toHaveValue("Texto que não pode se perder.");
  await expect(salvar(page)).toBeEnabled();

  derrubar = false;
  await salvar(page).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue(titulo);
});

test("aviso ao sair com alteração: link do app e botão Voltar abrem a confirmação; sem alteração não há aviso", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/inicio");
  await page.goto("/estudos/gerenciar/novo");

  // sem alteração: o link do app leva direto
  await linkInicio(page).dispatchEvent("click");
  await expect(page).toHaveURL(/\/inicio/);

  // com alteração: link do app
  await page.goto("/estudos/gerenciar/novo");
  await page.getByLabel("Título", { exact: true }).fill("Algo digitado");
  await linkInicio(page).dispatchEvent("click");
  const confirmacao = page.getByRole("dialog", { name: "Sair sem salvar?" });
  await expect(confirmacao).toBeVisible();
  await expect(page).toHaveURL(/\/estudos\/gerenciar\/novo/);
  await confirmacao.getByRole("button", { name: "Continuar editando" }).click();
  await expect(confirmacao).toBeHidden();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Algo digitado");
  await linkInicio(page).dispatchEvent("click");
  await confirmacao.getByRole("button", { name: "Sair sem salvar" }).click();
  await expect(page).toHaveURL(/\/inicio/);

  // com alteração: botão Voltar do navegador
  await page.goto("/estudos/gerenciar/novo");
  await page.getByLabel("Título", { exact: true }).fill("Outro texto");
  await page.goBack();
  await expect(confirmacao).toBeVisible();
  await expect(page).toHaveURL(/\/estudos\/gerenciar\/novo/);
  await confirmacao.getByRole("button", { name: "Continuar editando" }).click();
  await expect(page.getByLabel("Título", { exact: true })).toHaveValue("Outro texto");
});

test("ao fechar a aba com alteração o navegador pergunta (beforeunload); sem alteração, não", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/estudos/gerenciar/novo");
  const tipos: string[] = [];
  page.on("dialog", (d) => {
    tipos.push(d.type());
    void d.dismiss();
  });
  await page.reload();
  expect(tipos).toEqual([]); // sem alteração: nenhum aviso
  await page.getByLabel("Título", { exact: true }).fill("Não salvo");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeunload", { cancelable: true })));
  const evento = await page.evaluate(() => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  });
  expect(evento).toBe(true);
});
