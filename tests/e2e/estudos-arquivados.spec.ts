// T080 (História 6 da 010): a seção "Arquivados" e o acesso acompanhando as mudanças, no celular. Só o que a pessoa leria se
// estivesse publicado; mesmos filtros, busca e "Carregar mais" da lista principal; sair/entrar do ministério; desativar o
// ministério (pela tela do administrador) arquiva os publicados e os rascunhos ficam; publicar/desarquivar mostram o
// ministério desativado; reativar não republica; ex-líder lê mas não gerencia. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarEstudoDireto, haDias, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/avisos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, outroLider: Pessoa, px: Pessoa, nm: Pessoa;
let X: { id: string; nome: string }, Y: { id: string; nome: string };

test.beforeAll(async () => {
  adm = await criarPessoa("AdmArq", sufixo, { administrador: true });
  lx = await criarPessoa("LxArq", sufixo);
  outroLider = await criarPessoa("Lx2Arq", sufixo);
  px = await criarPessoa("PxArq", sufixo);
  nm = await criarPessoa("NmArq", sufixo);
});

test.beforeEach(async () => {
  await limparEstudos();
  // cada teste tem os próprios ministérios (os testes mexem na participação e na situação deles)
  const rodada = `${sufixo}${Math.floor(Math.random() * 1000)}`;
  X = await criarMinisterio(`Ministério X Arq ${rodada}`);
  Y = await criarMinisterio(`Ministério Y Arq ${rodada}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

const t = (c: string) => `${c} ${sufixo}`;
const link = (page: Page, titulo: string) => page.getByRole("link", { name: new RegExp(titulo) });
const situacaoDe = async (id: string) => (await clienteAdmin().from("estudos").select("situacao").eq("id", id).single()).data?.situacao;

test("Arquivados mostra só o que a pessoa leria se estivesse publicado, do mais recente ao mais antigo, com filtros e busca", async ({ page }) => {
  await criarEstudoDireto({ escopo: null, estado: "arquivado", publicadoEm: haDias(20), titulo: t("Geral antigo") });
  await criarEstudoDireto({ escopo: X.id, estado: "arquivado", publicadoEm: haDias(10), titulo: t("X recente") });
  await criarEstudoDireto({ escopo: Y.id, estado: "arquivado", publicadoEm: haDias(5), titulo: t("Y alheio") });
  await criarEstudoDireto({ escopo: X.id, estado: "rascunho", titulo: t("X rascunho") });
  await criarEstudoDireto({ escopo: X.id, estado: "publicado", publicadoEm: haDias(1), titulo: t("X publicado") });

  await entrarCom(page, px.email);
  await page.goto("/estudos");
  await page.getByRole("link", { name: "Ver estudos arquivados" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Estudos arquivados" })).toBeVisible();

  const itens = page.getByRole("link", { name: new RegExp(`(X recente|Geral antigo|Y alheio|X rascunho|X publicado) ${sufixo}`) });
  await expect(itens).toHaveCount(2);
  const textos = await itens.allInnerTexts();
  expect(textos[0]).toContain(t("X recente"));
  expect(textos[1]).toContain(t("Geral antigo"));
  await expect(page.getByText(t("Y alheio"))).toHaveCount(0);
  await expect(page.getByText(t("X rascunho"))).toHaveCount(0);
  await expect(page.getByText(t("X publicado"))).toHaveCount(0);

  // os mesmos filtros da lista principal
  const nav = page.getByRole("navigation", { name: "Filtrar estudos" });
  await expect(nav.getByRole("link", { name: "Todos" })).toHaveAttribute("aria-current", "true");
  await nav.getByRole("link", { name: "Da igreja" }).click();
  await expect(link(page, t("Geral antigo"))).toBeVisible();
  await expect(link(page, t("X recente"))).toHaveCount(0);
  await nav.getByRole("link", { name: X.nome, exact: true }).click();
  await expect(link(page, t("X recente"))).toBeVisible();
  await expect(link(page, t("Geral antigo"))).toHaveCount(0);

  // a mesma busca por parte do título, combinada com o filtro
  await nav.getByRole("link", { name: "Todos" }).click();
  await expect(nav.getByRole("link", { name: "Todos" })).toHaveAttribute("aria-current", "true");
  await page.getByLabel("Buscar por título").fill("geral ANTIGO");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(link(page, t("Geral antigo"))).toBeVisible();
  await expect(link(page, t("X recente"))).toHaveCount(0);
  await page.getByLabel("Buscar por título").fill("não existe esse");
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByText("Nenhum estudo arquivado encontrado para esta busca.")).toBeVisible();

  // abre normalmente
  await page.goto("/estudos/arquivados");
  await link(page, t("X recente")).click();
  await expect(page.getByRole("heading", { level: 1, name: t("X recente") })).toBeVisible();
});

test("Arquivados pagina de 10 em 10 com Carregar mais", async ({ page }) => {
  test.setTimeout(90_000);
  await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      criarEstudoDireto({ escopo: null, estado: "arquivado", publicadoEm: haDias(i + 1), titulo: `Arquivo ${String(i + 1).padStart(3, "0")} ${sufixo}` }),
    ),
  );
  await entrarCom(page, px.email);
  await page.goto("/estudos/arquivados");
  const itens = page.getByRole("link", { name: new RegExp(`^.*Arquivo \\d{3} ${sufixo}`) });
  await expect(itens).toHaveCount(10);
  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(itens).toHaveCount(12);
  await expect(page.getByRole("link", { name: "Carregar mais" })).toHaveCount(0);
});

test("quem sai do ministério deixa de ver publicados e arquivados dele; quem entra passa a ver (publicados na lista, arquivados em Arquivados)", async ({ page }) => {
  await criarEstudoDireto({ escopo: X.id, estado: "publicado", titulo: t("X publicado") });
  await criarEstudoDireto({ escopo: X.id, estado: "arquivado", publicadoEm: haDias(9), titulo: t("X arquivado") });
  const admin = clienteAdmin();

  await entrarCom(page, px.email);
  await page.goto("/estudos");
  await expect(link(page, t("X publicado"))).toBeVisible();
  await page.goto("/estudos/arquivados");
  await expect(link(page, t("X arquivado"))).toBeVisible();

  // PX sai: some tudo na próxima consulta
  await admin.from("participacoes_ministerio").delete().eq("ministerio_id", X.id).eq("perfil_id", px.id);
  await page.goto("/estudos");
  await expect(link(page, t("X publicado"))).toHaveCount(0);
  await page.goto("/estudos/arquivados");
  await expect(link(page, t("X arquivado"))).toHaveCount(0);
  await sairDoApp(page);

  // NM (de fora) entra: passa a ver os dois
  await entrarCom(page, nm.email);
  await page.goto("/estudos");
  await expect(link(page, t("X publicado"))).toHaveCount(0);
  await vincular(nm.id, X.id, "participante");
  await page.goto("/estudos");
  await expect(link(page, t("X publicado"))).toBeVisible();
  await expect(link(page, t("X arquivado"))).toHaveCount(0); // arquivado não aparece na lista principal
  await page.goto("/estudos/arquivados");
  await expect(link(page, t("X arquivado"))).toBeVisible();
  await expect(link(page, t("X publicado"))).toHaveCount(0);
});

test("desativar o ministério arquiva os publicados e mantém rascunhos; publicar e desarquivar mostram o motivo; reativar não republica", async ({ page }) => {
  const publicado = (await criarEstudoDireto({ escopo: X.id, estado: "publicado", titulo: t("X publicado") })).id;
  const rascunho = (await criarEstudoDireto({ escopo: X.id, estado: "rascunho", titulo: t("X rascunho") })).id;

  await entrarCom(page, adm.email);
  await page.goto(`/ministerios/${X.id}/ajustes`);
  await page.getByRole("button", { name: "Desativar ministério" }).click();
  await page.getByRole("button", { name: "Confirmar desativação" }).click();
  await expect(page.getByText("Ministério desativado")).toBeVisible();

  expect(await situacaoDe(publicado)).toBe("arquivado");
  expect(await situacaoDe(rascunho)).toBe("rascunho");

  // o gestor vê o arquivado e o rascunho, e NÃO pode desarquivar nem publicar: o ministério está desativado
  await page.goto(`/estudos/gerenciar/${publicado}`);
  await expect(page.getByTestId("situacao-estudo")).toContainText("Arquivado");
  await expect(page.getByText("O ministério deste estudo está desativado: não é possível desarquivá-lo.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Desarquivar/ })).toHaveCount(0);
  await page.goto(`/estudos/gerenciar/${rascunho}`);
  await expect(page.getByText("O ministério deste estudo está desativado: não é possível publicá-lo.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Publicar/ })).toHaveCount(0);
  await sairDoApp(page);

  // o participante o lê em Arquivados (e o ministério desativado aparece no filtro de lá, não no da lista principal)
  await entrarCom(page, px.email);
  await page.goto("/estudos");
  await expect(link(page, t("X publicado"))).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Filtrar estudos" }).getByRole("link", { name: X.nome, exact: true })).toHaveCount(0);
  await page.goto("/estudos/arquivados");
  await expect(link(page, t("X publicado"))).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Filtrar estudos" }).getByRole("link", { name: X.nome, exact: true })).toBeVisible();
  await sairDoApp(page);

  // reativar o ministério não republica nada; só desarquivar traz o estudo de volta
  await entrarCom(page, adm.email);
  await page.goto(`/ministerios/${X.id}/ajustes`);
  await page.getByRole("button", { name: "Reativar ministério" }).click();
  await expect(page.getByRole("button", { name: "Desativar ministério" })).toBeVisible();
  expect(await situacaoDe(publicado)).toBe("arquivado");
  await page.goto(`/estudos/gerenciar/${publicado}`);
  await page.getByRole("button", { name: /^Desarquivar/ }).click();
  await expect(page.getByTestId("situacao-estudo")).toContainText("Publicado");
  expect(await situacaoDe(publicado)).toBe("publicado");
});

test("o ex-líder (rebaixado a participante) não gerencia mais, mas lê o que ainda participa", async ({ page }) => {
  const id = (await criarEstudoDireto({ escopo: X.id, estado: "publicado", titulo: t("X lido") })).id;
  const rascunho = (await criarEstudoDireto({ escopo: X.id, estado: "rascunho", titulo: t("X rascunho") })).id;

  await entrarCom(page, lx.email);
  await page.goto(`/estudos/gerenciar/${rascunho}`);
  await expect(page.getByRole("heading", { level: 1, name: "Editar estudo" })).toBeVisible();

  // o ministério não pode ficar sem líder: entra outro antes de LX ser rebaixado
  await vincular(outroLider.id, X.id, "lider");
  const { error } = await clienteAdmin().from("participacoes_ministerio").update({ papel: "participante" }).eq("ministerio_id", X.id).eq("perfil_id", lx.id);
  expect(error).toBeNull();
  await page.goto(`/estudos/gerenciar/${rascunho}`);
  await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
  await page.goto(`/estudos/gerenciar/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
  await page.goto(`/estudos/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: t("X lido") })).toBeVisible();
  await page.goto(`/estudos/${rascunho}`);
  await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
});
