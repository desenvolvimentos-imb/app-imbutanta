// T022 (História 1 da 010): o membro lê os estudos que lhe dizem respeito: lista, selos, "Novo", filtro, busca, paginação,
// leitura completa e administrador. O conteúdo é criado direto no banco (sem usar telas de gestão).
import { expect, test } from "@playwright/test";
import { escolherFiltro, opcaoAtual, opcoesDoFiltro } from "./ajuda/filtro";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, criarEstudosEmLote, haDias, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular } from "./ajuda/avisos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

const item = (page: import("@playwright/test").Page, titulo: string) => page.getByRole("link", { name: new RegExp(titulo) });

test("o destino Estudos da navegação principal abre a lista em 1 toque, e abrir um estudo é mais 1 toque", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/inicio");
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Estudos/ }).click();
  await expect(page).toHaveURL(/\/estudos$/);
  await expect(page.getByRole("heading", { level: 1, name: "Estudos" })).toBeVisible();
  await item(page, m.titulos.G2).click();
  await expect(page).toHaveURL(new RegExp(`/estudos/${m.estudos.G2}$`));
});

test("o participante de X vê o geral e o X, nunca os de Y, nem rascunho, nem arquivado; do mais recente ao mais antigo", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/estudos");
  await expect(item(page, m.titulos.G2)).toBeVisible();
  await expect(item(page, m.titulos.X2)).toBeVisible();
  for (const c of ["G1", "G3", "X1", "X3", "Y1", "Y2", "Z1", "Z3"] as const) {
    await expect(page.getByText(m.titulos[c]), `${c} não aparece na lista principal`).toHaveCount(0);
  }
  const textos = await page.getByRole("listitem").filter({ has: page.getByRole("link") }).allInnerTexts();
  const posicao = (t: string) => textos.findIndex((x) => x.includes(t));
  expect(posicao(m.titulos.G2)).toBeGreaterThanOrEqual(0);
  expect(posicao(m.titulos.G2)).toBeLessThan(posicao(m.titulos.X2)); // G2: há 2 dias; X2: há 9
});

test("cada item mostra capa (com alt), escopo, título, resumo e data; 'Novo' só até 7 dias", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/estudos");
  const g2 = item(page, m.titulos.G2);
  await expect(g2).toContainText("Da igreja");
  await expect(g2).toContainText("Novo");
  await expect(g2).toContainText("Resumo fictício do estudo.");
  await expect(g2).toContainText(/Publicado em \d{1,2} de \w+ de \d{4}/);
  await expect(g2.getByRole("img", { name: "Capa de G2" })).toBeVisible();
  const x2 = item(page, m.titulos.X2);
  await expect(x2).toContainText(m.ministerios.X.nome);
  await expect(x2).not.toContainText("Novo"); // publicado há 9 dias
  await expect(x2.getByRole("img")).toHaveCount(0); // sem capa: nada
});

test('"Novo" aparece em publicado de até 7 dias (4 dias) e não passa disso', async ({ page }) => {
  await entrarCom(page, m.atores.PY.email);
  await page.goto("/estudos");
  await expect(item(page, m.titulos.Y2)).toContainText("Novo");
  // Depois de aberto, o selo some neste aparelho (035).
  await item(page, m.titulos.Y2).click();
  await expect(page.getByRole("heading", { level: 1, name: m.titulos.Y2 })).toBeVisible();
  await page.goto("/estudos");
  await expect(item(page, m.titulos.Y2)).not.toContainText("Novo");
});

test("filtro: Todos, Da igreja e o ministério da pessoa", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/estudos");
  const nome = "Filtrar estudos por ministério";
  expect(await opcaoAtual(page, nome)).toBe("Todos");
  await escolherFiltro(page, nome, "Da igreja");
  await expect(page).toHaveURL(/f=igreja/);
  expect(await opcaoAtual(page, nome)).toBe("Da igreja");
  await expect(page.getByText(m.titulos.G2)).toBeVisible();
  await expect(page.getByText(m.titulos.X2)).toHaveCount(0);
  await escolherFiltro(page, nome, m.ministerios.X.nome);
  await expect(page.getByText(m.titulos.X2)).toBeVisible();
  await expect(page.getByText(m.titulos.G2)).toHaveCount(0);
});

test("busca por parte do título, sem diferenciar acento nem maiúscula, e combinada com o filtro", async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Busca ${Date.now()}`);
  const leitor = await criarPessoa("Busca", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  const sufixo = ministerio.id.slice(0, 6);
  await criarEstudoDireto({ escopo: null, titulo: `Pregação sobre João ${sufixo}` });
  await criarEstudoDireto({ escopo: ministerio.id, titulo: `Oração do ministério ${sufixo}` });
  await criarEstudoDireto({ escopo: null, titulo: `Oração da igreja ${sufixo}` });
  await entrarCom(page, leitor.email);
  await page.goto("/estudos");

  await page.getByLabel("Buscar por título").fill("PREGACAO");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(/q=PREGACAO/);
  await expect(page.getByText(`Pregação sobre João ${sufixo}`)).toBeVisible();
  await expect(page.getByText(`Oração do ministério ${sufixo}`)).toHaveCount(0);

  // Combinada com o filtro: "oracao" no ministério mostra só o do ministério.
  await page.goto(`/estudos?f=${ministerio.id}`);
  await page.getByLabel("Buscar por título").fill("oracao");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page).toHaveURL(new RegExp(`f=${ministerio.id}`));
  await expect(page.getByText(`Oração do ministério ${sufixo}`)).toBeVisible();
  await expect(page.getByText(`Oração da igreja ${sufixo}`)).toHaveCount(0);

  // Curingas do banco valem como letras comuns.
  await page.goto("/estudos?q=%25");
  await expect(page.getByText("Nenhum estudo encontrado para esta busca.")).toBeVisible();
});

test("lista vazia mostra mensagem amigável por filtro e por busca", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos?f=${m.ministerios.Z.id}`);
  await expect(page.getByText("Nenhum estudo deste ministério no momento.")).toBeVisible();
  await page.goto("/estudos?q=zzzzinexistente");
  await expect(page.getByText("Nenhum estudo encontrado para esta busca.")).toBeVisible();
});

test('"Carregar mais": 10 na primeira página e mais 10 a cada toque, até o fim', async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Muitos ${Date.now()}`);
  const leitor = await criarPessoa("Muitos", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  const prefixo = `Estudo numerado ${ministerio.id.slice(0, 6)}`;
  await criarEstudosEmLote(25, prefixo, { escopo: ministerio.id });
  await entrarCom(page, leitor.email);
  await page.goto(`/estudos?f=${ministerio.id}`);
  const itens = () => page.getByRole("listitem").filter({ hasText: prefixo });
  await expect(itens()).toHaveCount(10);
  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(itens()).toHaveCount(20);
  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(itens()).toHaveCount(25);
  await expect(page.getByRole("link", { name: "Carregar mais" })).toHaveCount(0);
});

test('"Carregar mais" não faz a pessoa perder o ponto em que estava (a rolagem se mantém)', async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Rolagem ${Date.now()}`);
  const leitor = await criarPessoa("Rolagem", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  const prefixo = `Rolagem ${ministerio.id.slice(0, 6)}`;
  await criarEstudosEmLote(15, prefixo, { escopo: ministerio.id });
  await entrarCom(page, leitor.email);
  await page.goto(`/estudos?f=${ministerio.id}`);
  const botao = page.getByRole("link", { name: "Carregar mais" });
  await botao.scrollIntoViewIfNeeded();
  const antes = await page.evaluate(() => window.scrollY);
  expect(antes, "a página rolou até o botão").toBeGreaterThan(0);
  await botao.click();
  await expect(page.getByRole("listitem").filter({ hasText: prefixo })).toHaveCount(15);
  expect(await page.evaluate(() => window.scrollY)).toBe(antes);
});

test("a página do estudo mostra título, escopo, data, 'editado em' só quando houver, e os blocos de texto na ordem", async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Texto ${Date.now()}`);
  const leitor = await criarPessoa("Leitor", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  const { id } = await criarEstudoDireto({
    escopo: ministerio.id,
    titulo: `Formatado ${Date.now()}`,
    blocos: [
      { tipo: "texto", texto: "## Primeiro título\n\nUm parágrafo com **negrito** e *itálico* e [o site](https://exemplo.org).\n\n- primeiro item\n- segundo item" },
      { tipo: "texto", texto: "Segundo bloco, depois do primeiro." },
    ],
  });
  await entrarCom(page, leitor.email);
  await page.goto(`/estudos/${id}`);
  await expect(page.getByText(ministerio.nome)).toBeVisible();
  await expect(page.getByText(/Publicado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
  await expect(page.getByText(/Editado em/)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "Primeiro título" })).toBeVisible();
  await expect(page.locator("strong", { hasText: "negrito" })).toBeVisible();
  await expect(page.locator("em", { hasText: "itálico" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "primeiro item" })).toBeVisible();
  const link = page.getByRole("link", { name: /o site/ });
  await expect(link).toHaveAttribute("href", "https://exemplo.org");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(link).toHaveAttribute("rel", /noreferrer/);
  const principal = await page.locator("main").innerText();
  expect(principal.indexOf("Primeiro título")).toBeLessThan(principal.indexOf("Segundo bloco"));

  await clienteAdmin().from("estudos").update({ editado_em: haDias(0) }).eq("id", id);
  await page.reload();
  await expect(page.getByText(/Editado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
});

test("o administrador vê todos; o filtro lista cada ministério ativo uma só vez, mesmo participando de ministérios", async ({ page }) => {
  await vincular(m.atores.ADM.id, m.ministerios.X.id, "participante");
  await entrarCom(page, m.atores.ADM.email);
  // Os testes anteriores deixaram estudos publicados (a lista mostra 10 por vez): pede a lista inteira.
  await page.goto("/estudos?limite=100");
  for (const c of ["G2", "X2", "Y2"] as const) await expect(page.getByText(m.titulos[c])).toBeVisible();
  const opcoes = await opcoesDoFiltro(page, "Filtrar estudos por ministério");
  expect(opcoes.filter((o) => o === m.ministerios.X.nome)).toHaveLength(1);
  expect(opcoes.filter((o) => o === m.ministerios.Y.nome)).toHaveLength(1);
  expect(opcoes).not.toContain(m.ministerios.Z.nome);
  await expect(page.getByText(m.titulos.G2)).toHaveCount(1);
  await expect(page.getByText(m.titulos.X2)).toHaveCount(1);
});

test("as datas aparecem no formato brasileiro e no fuso de São Paulo (23h de SP mostra o dia certo)", async ({ page }) => {
  // 23h em São Paulo do dia 10/12 = 02h UTC do dia 11/12: pelo UTC o dia seria 11.
  const { id } = await criarEstudoDireto({ escopo: null, titulo: `Fuso ${m.sufixo}`, publicadoEm: "2026-12-11T02:00:00.000Z" });
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${id}`);
  await expect(page.getByText("Publicado em 10 de dezembro de 2026")).toBeVisible();
});

test("a tela não rola para o lado em 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await entrarCom(page, m.atores.PX.email);
  for (const rota of ["/estudos", `/estudos/${m.estudos.G2}`]) {
    await page.goto(rota);
    const largura = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
    expect(largura.rolagem, rota).toBeLessThanOrEqual(largura.janela);
  }
});

test("cache das imagens: a segunda visita à lista e ao estudo não baixa de novo as capas nem as fotos", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  const cabecalhos: string[] = [];
  page.on("response", (r) => {
    if (/\/estudos\/[0-9a-f-]{36}\/imagem\//.test(r.url())) cabecalhos.push(`${r.status()} ${r.headers()["cache-control"] ?? ""}`);
  });
  const baixadas = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((e) => /\/estudos\/[0-9a-f-]{36}\/imagem\//.test(e.name))
        .map((e) => ({ url: e.name, bytes: (e as PerformanceResourceTiming).transferSize })),
    );
  const verTudo = async () => {
    await page.goto("/estudos");
    await expect(page.getByText(m.titulos.G2)).toBeVisible();
    await page.goto(`/estudos/${m.estudos.G2}`);
    await expect(page.getByAltText("Descrição da foto 1")).toBeVisible();
    await page.getByAltText("Descrição da foto 2").scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
  };

  // 1ª visita: as imagens vêm do servidor (precisa ter baixado a capa na lista e a capa e as 2 fotos no estudo)
  await verTudo();
  const primeira = await baixadas();
  expect(primeira.length).toBeGreaterThan(0);
  console.log(`[estudos] cabeçalhos das imagens: ${[...new Set(cabecalhos)].join(" | ")}`);
  // A resposta diz ao navegador para guardar a imagem (privada, por um ano, imutável: imagem nova tem id novo).
  expect([...new Set(cabecalhos)]).toEqual(["200 private, max-age=31536000, immutable"]);
  // O servidor de desenvolvimento ainda gasta cerca de 1 KB por imagem na segunda visita; a medição que vale é a do servidor de
  // produção (o do CI e o da Vercel), então a conferência de "nenhum byte" só roda lá.
  test.skip(!process.env.CI, "a segunda visita sem bytes só é conferida no servidor de produção");

  // 2ª visita: o mesmo navegador. As entradas desta página já nascem do cache: nenhum byte transferido pela rede.
  await page.goto("/estudos");
  await expect(page.getByText(m.titulos.G2)).toBeVisible();
  await page.waitForLoadState("networkidle");
  const lista = await baixadas();
  expect(lista.length).toBeGreaterThan(0);
  expect(lista.filter((i) => i.bytes > 0), "imagens da lista baixadas de novo").toEqual([]);

  await page.goto(`/estudos/${m.estudos.G2}`);
  await expect(page.getByAltText("Descrição da foto 1")).toBeVisible();
  await page.getByAltText("Descrição da foto 2").scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  const estudo = await baixadas();
  expect(estudo.length).toBeGreaterThan(0);
  expect(estudo.filter((i) => i.bytes > 0), "imagens do estudo baixadas de novo").toEqual([]);
});
