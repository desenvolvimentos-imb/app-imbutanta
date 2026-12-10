// T018 (História 1 da 007): o membro lê os informativos que lhe dizem respeito: lista, selos, "Novo",
// filtros, leitura completa e administrador. O conteúdo é criado direto no banco (sem usar telas de gestão).
import { expect, test } from "@playwright/test";
import { abrirFiltro } from "./ajuda/filtro";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import {
  criarInformativoDireto,
  criarMinisterio,
  criarPessoa,
  haDias,
  limparInformativos,
  montarMatriz,
  vincular,
  type Matriz,
} from "./ajuda/informativos";

let m: Matriz;

test.beforeAll(async () => {
  await limparInformativos();
  m = await montarMatriz();
});

test("o participante de X vê o geral e o X, nunca os de Y, nem rascunho, nem arquivado, com fixados no topo", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/informativos");
  await expect(page.getByRole("heading", { level: 1, name: "Informativos" })).toBeVisible();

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
  await page.goto("/informativos");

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
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: new RegExp(m.titulos.Y2) })).toContainText("Novo");
});

test("filtros: Todos, Gerais e o ministério da pessoa", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/informativos");

  const nav = page.getByRole("navigation", { name: "Filtrar informativos" });
  await expect(nav.getByRole("link", { name: "Todos" })).toHaveAttribute("aria-current", "true");
  await nav.getByRole("link", { name: "Gerais" }).click();
  await expect(page).toHaveURL(/f=gerais/);
  await expect(nav.getByRole("link", { name: "Gerais" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByText(m.titulos.G2)).toBeVisible();
  await expect(page.getByText(m.titulos.X2)).toHaveCount(0);

  await nav.getByRole("link", { name: m.ministerios.X.nome, exact: true }).click();
  await expect(page.getByText(m.titulos.X2)).toBeVisible();
  await expect(page.getByText(m.titulos.G2)).toHaveCount(0);
});

test("lista vazia mostra mensagem amigável por filtro", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  // Z (desativado) não tem publicados: o filtro cai no vazio, sem erro.
  await page.goto(`/informativos?f=${m.ministerios.Z.id}`);
  await expect(page.getByText("Nenhum informativo deste ministério no momento.")).toBeVisible();
});

test("tocar no item abre o informativo completo: escopo, título, data, texto formatado e imagem com alt", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/informativos");
  await page.getByRole("link", { name: new RegExp(m.titulos.X2) }).click();

  await expect(page).toHaveURL(new RegExp(`/informativos/${m.informativos.X2}$`));
  await expect(page.getByRole("heading", { level: 1, name: m.titulos.X2 })).toBeVisible();
  await expect(page.getByText(m.ministerios.X.nome)).toBeVisible();
  await expect(page.getByText(/Publicado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
  await expect(page.getByText("Conteúdo fictício de teste.")).toBeVisible();
  const imagem = page.getByRole("img", { name: `Descrição fictícia da imagem de ${m.titulos.X2}` });
  await expect(imagem).toBeVisible();
  await expect(imagem).toHaveAttribute("src", new RegExp(`/informativos/${m.informativos.X2}/imagem\\?t=leitura`));
  await expect(page.getByText(/Editado em/)).toHaveCount(0);
});

test('"editado em" aparece quando o informativo foi editado depois de publicado', async ({ page }) => {
  await clienteAdmin().from("informativos").update({ editado_em: haDias(0) }).eq("id", m.informativos.G2);
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/informativos/${m.informativos.G2}`);
  await expect(page.getByText(/Editado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
});

test("texto formatado: negrito, lista e link seguro; marcas perigosas não executam", async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Formato ${Date.now()}`);
  const leitor = await criarPessoa("Leitor", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  const id = await criarInformativoDireto({
    ministerioId: ministerio.id,
    titulo: `Formatado ${Date.now()}`,
    // O banco recusa marcas de HTML; o que a tela recebe já está limpo. O link perigoso vira texto (ver T006).
    texto: "Veja **em negrito** e [o site](https://exemplo.org).\n\n- primeiro\n- segundo\n\n[perigoso](/relativo)",
  });
  await entrarCom(page, leitor.email);
  await page.goto(`/informativos/${id}`);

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
  await page.goto("/informativos");

  for (const c of ["G2", "X2", "Y2"] as const) await expect(page.getByText(m.titulos[c])).toBeVisible();
  const nav = await abrirFiltro(page, "Filtrar informativos"); // 021: com muitos ministérios o filtro é uma folha
  await expect(nav.getByRole("link", { name: m.ministerios.X.nome, exact: true })).toHaveCount(1);
  await expect(nav.getByRole("link", { name: m.ministerios.Y.nome, exact: true })).toHaveCount(1);
  // Z está desativado: não é filtro; e cada informativo aparece uma só vez na lista.
  await expect(nav.getByRole("link", { name: m.ministerios.Z.nome, exact: true })).toHaveCount(0);
  await expect(page.getByText(m.titulos.G2)).toHaveCount(1);
  await expect(page.getByText(m.titulos.X2)).toHaveCount(1);
});

test('"Mostrar mais" carrega de 20 em 20 até o fim', async ({ page }) => {
  const ministerio = await criarMinisterio(`Min Muitos ${Date.now()}`);
  const leitor = await criarPessoa("Muitos", `${Date.now()}`);
  await vincular(leitor.id, ministerio.id, "participante");
  for (let i = 1; i <= 25; i++) {
    await criarInformativoDireto({ ministerioId: ministerio.id, titulo: `Aviso numerado ${String(i).padStart(2, "0")} ${ministerio.id.slice(0, 6)}`, publicadoEm: haDias(i) });
  }
  await entrarCom(page, leitor.email);
  await page.goto(`/informativos?f=${ministerio.id}`);
  await expect(page.getByRole("listitem").filter({ hasText: "Aviso numerado" })).toHaveCount(20);
  await page.getByRole("link", { name: "Mostrar mais" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Aviso numerado" })).toHaveCount(25);
  await expect(page.getByRole("link", { name: "Mostrar mais" })).toHaveCount(0);
});

test("a tela não rola para o lado em 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await entrarCom(page, m.atores.PX.email);
  for (const rota of ["/informativos", `/informativos/${m.informativos.X2}`]) {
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

  await page.goto("/informativos");
  await expect.poll(async () => (await miniaturas()).length).toBeGreaterThan(0);
  const primeira = await miniaturas();
  expect(primeira.some((r) => r.transferido > 0), "a primeira visita baixa as imagens").toBe(true);

  await page.goto("/informativos");
  await expect.poll(async () => (await miniaturas()).length).toBeGreaterThan(0);
  const segunda = await miniaturas();
  expect(segunda.every((r) => r.transferido === 0), "a segunda visita usa o que já está guardado").toBe(true);
});
