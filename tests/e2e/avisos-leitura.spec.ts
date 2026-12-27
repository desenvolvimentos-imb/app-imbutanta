// T018 (História 1 da 007): o membro lê os avisos que lhe dizem respeito: lista, selos, "Novo",
// filtros, leitura completa e administrador. O conteúdo é criado direto no banco (sem usar telas de gestão).
import { expect, test } from "@playwright/test";
import { escolherFiltro, opcaoAtual, opcoesDoFiltro } from "./ajuda/filtro";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import {
  criarAvisoDireto,
  criarMinisterio,
  criarPessoa,
  haDias,
  limparAvisos,
  montarMatriz,
  vincular,
  type Matriz,
} from "./ajuda/avisos";

let m: Matriz;

test.beforeAll(async () => {
  await limparAvisos();
  m = await montarMatriz();
});

test("o participante de X vê o geral e o X, nunca os de Y, nem rascunho, nem arquivado, com fixados no topo", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/avisos");
  await expect(page.getByRole("heading", { level: 1, name: "Avisos" })).toBeVisible();

  await expect(page.getByRole("link", { name: new RegExp(m.titulos.G2) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(m.titulos.X2) })).toBeVisible();
  for (const c of ["G1", "G3", "G4", "X1", "X3", "X4", "Y1", "Y2", "Z1", "Z3"] as const) {
    await expect(page.getByText(m.titulos[c]), `${c} não aparece na lista principal`).toHaveCount(0);
  }

  // Os dois são fixados: o mais recente (G2, há 2 dias) vem antes do X2 (há 9 dias).
  const textos = await page.getByRole("listitem").filter({ has: page.getByRole("link") }).allInnerTexts();
  const posicao = (t: string) => textos.findIndex((x) => x.includes(t));
  expect(posicao(m.titulos.G2)).toBeGreaterThanOrEqual(0);
  expect(posicao(m.titulos.G2)).toBeLessThan(posicao(m.titulos.X2));
});

test("cada item mostra escopo, selos, título, data, trecho e miniatura (com a descrição como alt)", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/avisos");

  const itemG2 = page.getByRole("link", { name: new RegExp(m.titulos.G2) });
  await expect(itemG2).toContainText("Fixado");
  await expect(itemG2).toContainText("Geral");
  await expect(itemG2).toContainText("Novo");
  await expect(itemG2).toContainText(/Publicado em \d{1,2} de \w+ de \d{4}/);
  await expect(itemG2).toContainText("Conteúdo fictício de teste.");
  await expect(itemG2.getByRole("img", { name: `Descrição fictícia da imagem de ${m.titulos.G2}` })).toBeVisible();

  const itemX2 = page.getByRole("link", { name: new RegExp(m.titulos.X2) });
  await expect(itemX2).toContainText(m.ministerios.X.nome);
  await expect(itemX2).not.toContainText("Novo"); // publicado há 9 dias
});

test('"Novo" aparece em publicado de até 7 dias (4 dias) e não passa disso', async ({ page }) => {
  await entrarCom(page, m.atores.PY.email);
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: new RegExp(m.titulos.Y2) })).toContainText("Novo");
  // Depois de aberto, o selo some neste aparelho (035).
  await page.getByRole("link", { name: new RegExp(m.titulos.Y2) }).click();
  await expect(page.getByRole("heading", { level: 1, name: m.titulos.Y2 })).toBeVisible();
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: new RegExp(m.titulos.Y2) })).not.toContainText("Novo");
});

test("filtros: Todos, Gerais e o ministério da pessoa", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/avisos");

  const nome = "Filtrar avisos por ministério";
  expect(await opcaoAtual(page, nome)).toBe("Todos");
  await escolherFiltro(page, nome, "Gerais");
  await expect(page).toHaveURL(/f=gerais/);
  expect(await opcaoAtual(page, nome)).toBe("Gerais");
  await expect(page.getByText(m.titulos.G2)).toBeVisible();
  await expect(page.getByText(m.titulos.X2)).toHaveCount(0);

  await escolherFiltro(page, nome, m.ministerios.X.nome);
  await expect(page.getByText(m.titulos.X2)).toBeVisible();
  await expect(page.getByText(m.titulos.G2)).toHaveCount(0);
});

test("lista vazia mostra mensagem amigável por filtro", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  // Z (desativado) não tem publicados: o filtro cai no vazio, sem erro.
  await page.goto(`/avisos?f=${m.ministerios.Z.id}`);
  await expect(page.getByText("Nenhum aviso deste ministério no momento.")).toBeVisible();
});

test("tocar no item abre o aviso completo: escopo, título, data, texto formatado e imagem com alt", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/avisos");
  await page.getByRole("link", { name: new RegExp(m.titulos.X2) }).click();

  await expect(page).toHaveURL(new RegExp(`/avisos/${m.avisos.X2}$`));
  await expect(page.getByRole("heading", { level: 1, name: m.titulos.X2 })).toBeVisible();
  await expect(page.getByText(m.ministerios.X.nome)).toBeVisible();
  await expect(page.getByText(/Publicado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
  await expect(page.getByText("Conteúdo fictício de teste.")).toBeVisible();
  const imagem = page.getByRole("img", { name: `Descrição fictícia da imagem de ${m.titulos.X2}` });
  await expect(imagem).toBeVisible();
  await expect(imagem).toHaveAttribute("src", new RegExp(`/avisos/${m.avisos.X2}/imagem\\?t=leitura`));
  await expect(page.getByText(/Editado em/)).toHaveCount(0);
});

test('"editado em" aparece quando o aviso foi editado depois de publicado', async ({ page }) => {
  await clienteAdmin().from("avisos").update({ editado_em: haDias(0) }).eq("id", m.avisos.G2);
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/avisos/${m.avisos.G2}`);
  await expect(page.getByText(/Editado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
});

test("texto formatado: negrito, lista e link seguro; marcas perigosas não executam", async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Formato ${Date.now()}`);
  const leitor = await criarPessoa("Leitor", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  const id = await criarAvisoDireto({
    ministerioId: ministerio.id,
    titulo: `Formatado ${Date.now()}`,
    // O banco recusa marcas de HTML; o que a tela recebe já está limpo. O link perigoso vira texto (ver T006).
    texto: "Veja **em negrito** e [o site](https://exemplo.org).\n\n- primeiro\n- segundo\n\n[perigoso](/relativo)",
  });
  await entrarCom(page, leitor.email);
  await page.goto(`/avisos/${id}`);

  await expect(page.locator("strong", { hasText: "em negrito" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "primeiro" })).toBeVisible();
  const link = page.getByRole("link", { name: /o site/ });
  await expect(link).toHaveAttribute("href", "https://exemplo.org");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(link).toHaveAttribute("rel", /noreferrer/);
  await expect(link).toContainText("(abre em nova aba)");
  // Endereço relativo não vira link: só texto.
  await expect(page.getByRole("link", { name: /perigoso/ })).toHaveCount(0);
  await expect(page.getByText("perigoso")).toBeVisible();
});

test("o administrador vê todos; o filtro lista cada ministério ativo uma só vez, mesmo participando de ministérios", async ({ page }) => {
  // O administrador também participa de X: o ministério não pode aparecer repetido no filtro.
  await vincular(m.atores.ADM.id, m.ministerios.X.id, "participante");
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/avisos");

  for (const c of ["G2", "X2", "Y2"] as const) await expect(page.getByText(m.titulos[c])).toBeVisible();
  const opcoes = await opcoesDoFiltro(page, "Filtrar avisos por ministério");
  expect(opcoes.filter((o) => o === m.ministerios.X.nome)).toHaveLength(1);
  expect(opcoes.filter((o) => o === m.ministerios.Y.nome)).toHaveLength(1);
  // Z está desativado: não é opção; e cada aviso aparece uma só vez na lista.
  expect(opcoes).not.toContain(m.ministerios.Z.nome);
  await expect(page.getByText(m.titulos.G2)).toHaveCount(1);
  await expect(page.getByText(m.titulos.X2)).toHaveCount(1);
});

test('"Mostrar mais" carrega de 20 em 20 até o fim', async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Muitos ${Date.now()}`);
  const leitor = await criarPessoa("Muitos", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  for (let i = 1; i <= 25; i++) {
    await criarAvisoDireto({ ministerioId: ministerio.id, titulo: `Aviso numerado ${String(i).padStart(2, "0")} ${ministerio.id.slice(0, 6)}`, publicadoEm: haDias(i) });
  }
  await entrarCom(page, leitor.email);
  await page.goto(`/avisos?f=${ministerio.id}`);
  await expect(page.getByRole("listitem").filter({ hasText: "Aviso numerado" })).toHaveCount(20);
  await page.getByRole("link", { name: "Mostrar mais" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Aviso numerado" })).toHaveCount(25);
  await expect(page.getByRole("link", { name: "Mostrar mais" })).toHaveCount(0);
});

test("a tela não rola para o lado em 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await entrarCom(page, m.atores.PX.email);
  for (const rota of ["/avisos", `/avisos/${m.avisos.X2}`]) {
    await page.goto(rota);
    const largura = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, janela: document.documentElement.clientWidth }));
    expect(largura.rolagem, rota).toBeLessThanOrEqual(largura.janela);
  }
});

// T075: as miniaturas são guardadas no navegador. A imagem tem cabeçalho "imutável" e o endereço traz a versão
// (`?v=`), então a segunda visita à lista não baixa de novo (o tráfego do plano gratuito depende disso).
test("duas visitas seguidas à lista não baixam as miniaturas de novo", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  const miniaturas = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((e) => e.name.includes("t=miniatura"))
        .map((e) => ({ url: e.name, transferido: (e as PerformanceResourceTiming).transferSize })),
    );

  await page.goto("/avisos");
  await expect.poll(async () => (await miniaturas()).length).toBeGreaterThan(0);
  const primeira = await miniaturas();
  expect(primeira.some((r) => r.transferido > 0), "a primeira visita baixa as imagens").toBe(true);

  await page.goto("/avisos");
  await expect.poll(async () => (await miniaturas()).length).toBeGreaterThan(0);
  const segunda = await miniaturas();
  expect(segunda.every((r) => r.transferido === 0), "a segunda visita usa o que já está guardado").toBe(true);
});
