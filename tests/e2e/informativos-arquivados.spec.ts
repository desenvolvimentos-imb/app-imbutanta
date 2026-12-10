// T069 (História 7 da 007): a seção "Arquivados" e o acesso acompanhando as mudanças, no celular. Só o que a
// pessoa leria se estivesse publicado; sair/entrar do ministério; desativar leva os publicados a "Arquivados"
// (rascunhos continuam rascunhos); reativar não republica; arquivar à mão e por validade vencida chegam lá.
// Só dados fictícios (ADR 0010).
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarInformativoDireto, criarMinisterio, criarPessoa, diaEm, haDias, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, px: Pessoa, nm: Pessoa;
let X: { id: string; nome: string }, Y: { id: string; nome: string };

test.beforeAll(async () => {
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  px = await criarPessoa("Px", sufixo);
  nm = await criarPessoa("Nm", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  Y = await criarMinisterio(`Ministério Y ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

test.beforeEach(async () => {
  await limparInformativos();
  // os testes mexem na participação: cada um começa com PX participante de X e NM de fora
  const admin = clienteAdmin();
  await admin.from("participacoes_ministerio").delete().eq("ministerio_id", X.id).in("perfil_id", [px.id, nm.id]);
  await vincular(px.id, X.id, "participante");
});

const t = (c: string) => `${c} ${sufixo}`;
const link = (page: Page, titulo: string) => page.getByRole("link", { name: new RegExp(titulo) });

test("Arquivados mostra só o que a pessoa leria se estivesse publicado, do mais recente ao mais antigo, com filtros", async ({ page }) => {
  await criarInformativoDireto({ ministerioId: null, situacao: "arquivado", publicadoEm: haDias(20), titulo: t("Geral antigo") });
  await criarInformativoDireto({ ministerioId: X.id, situacao: "arquivado", publicadoEm: haDias(10), titulo: t("X recente") });
  await criarInformativoDireto({ ministerioId: Y.id, situacao: "arquivado", publicadoEm: haDias(5), titulo: t("Y alheio") });
  await criarInformativoDireto({ ministerioId: X.id, situacao: "rascunho", titulo: t("X rascunho") });
  await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", publicadoEm: haDias(1), titulo: t("X publicado") });

  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await page.getByRole("link", { name: "Ver informativos arquivados" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Informativos arquivados" })).toBeVisible();

  const itens = page.getByRole("link", { name: new RegExp(`(X recente|Geral antigo|Y alheio|X rascunho|X publicado) ${sufixo}`) });
  await expect(itens).toHaveCount(2);
  const textos = await itens.allInnerTexts();
  expect(textos[0]).toContain(t("X recente"));
  expect(textos[1]).toContain(t("Geral antigo"));
  await expect(page.getByText(t("Y alheio"))).toHaveCount(0);
  await expect(page.getByText(t("X rascunho"))).toHaveCount(0);
  await expect(page.getByText(t("X publicado"))).toHaveCount(0);

  const nav = page.getByRole("navigation", { name: "Filtrar informativos" });
  await nav.getByRole("link", { name: "Gerais" }).click();
  await expect(link(page, t("Geral antigo"))).toBeVisible();
  await expect(link(page, t("X recente"))).toHaveCount(0);
  await nav.getByRole("link", { name: X.nome, exact: true }).click();
  await expect(link(page, t("X recente"))).toBeVisible();
  await expect(link(page, t("Geral antigo"))).toHaveCount(0);

  // abre normalmente
  await link(page, t("X recente")).click();
  await expect(page.getByRole("heading", { level: 1, name: t("X recente") })).toBeVisible();
});

test("quem sai do ministério deixa de ver publicados e arquivados dele; quem entra passa a ver", async ({ page }) => {
  await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", titulo: t("X publicado") });
  await criarInformativoDireto({ ministerioId: X.id, situacao: "arquivado", publicadoEm: haDias(9), titulo: t("X arquivado") });
  const admin = clienteAdmin();

  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(link(page, t("X publicado"))).toBeVisible();
  await page.goto("/informativos/arquivados");
  await expect(link(page, t("X arquivado"))).toBeVisible();

  // PX sai: some tudo na próxima consulta
  await admin.from("participacoes_ministerio").delete().eq("ministerio_id", X.id).eq("perfil_id", px.id);
  await page.goto("/informativos");
  await expect(link(page, t("X publicado"))).toHaveCount(0);
  await page.goto("/informativos/arquivados");
  await expect(link(page, t("X arquivado"))).toHaveCount(0);
  await sairDoApp(page);

  // NM (de fora) entra: passa a ver os dois
  await entrarCom(page, nm.email);
  await page.goto("/informativos");
  await expect(link(page, t("X publicado"))).toHaveCount(0);
  await vincular(nm.id, X.id, "participante");
  await page.goto("/informativos");
  await expect(link(page, t("X publicado"))).toBeVisible();
  await page.goto("/informativos/arquivados");
  await expect(link(page, t("X arquivado"))).toBeVisible();
});

test("desativar o ministério leva os publicados a Arquivados; rascunhos ficam; reativar não republica", async ({ page }) => {
  const idPublicado = await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", titulo: t("X publicado") });
  const idRascunho = await criarInformativoDireto({ ministerioId: X.id, situacao: "rascunho", titulo: t("X rascunho") });
  const admin = clienteAdmin();

  await entrarCom(page, adm.email);
  await page.goto(`/ministerios/${X.id}`);
  await page.getByRole("button", { name: "Desativar ministério" }).click();
  await page.getByRole("button", { name: "Confirmar desativação" }).click();
  await expect(page.getByText("Ministério desativado")).toBeVisible();

  const situacao = async (id: string) => (await admin.from("informativos").select("situacao").eq("id", id).single()).data?.situacao;
  expect(await situacao(idPublicado)).toBe("arquivado");
  expect(await situacao(idRascunho)).toBe("rascunho");

  // o gestor vê o publicado como arquivado e não pode publicá-lo: o ministério está desativado
  await page.goto(`/informativos/gerenciar/${idPublicado}`);
  await expect(page.getByText("Este ministério está desativado")).toBeVisible();
  await expect(page.getByRole("button", { name: /Publicar/ })).toHaveCount(0);
  await sairDoApp(page);

  // o participante o lê em "Arquivados"
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(link(page, t("X publicado"))).toHaveCount(0);
  await page.goto("/informativos/arquivados");
  await expect(link(page, t("X publicado"))).toBeVisible();
  await sairDoApp(page);

  // reativar o ministério não republica nada
  await entrarCom(page, adm.email);
  await page.goto(`/ministerios/${X.id}`);
  await page.getByRole("button", { name: "Reativar ministério" }).click();
  await expect(page.getByRole("button", { name: "Desativar ministério" })).toBeVisible();
  expect(await situacao(idPublicado)).toBe("arquivado");
  await page.goto(`/informativos/gerenciar/${idPublicado}`);
  await expect(page.getByRole("button", { name: /Voltar a publicar/ })).toBeVisible();
});

test("arquivar à mão e validade vencida levam à mesma seção", async ({ page }) => {
  const manual = await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", titulo: t("Arquivado à mão") });
  await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", validade: diaEm(-1), titulo: t("Vencido") });

  await entrarCom(page, lx.email);
  await page.goto(`/informativos/gerenciar/${manual}`);
  await page.getByRole("button", { name: `Arquivar ${t("Arquivado à mão")}` }).click();
  await expect(page.getByTestId("situacao-informativo")).toContainText("Arquivado");
  await sairDoApp(page);

  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(page.getByText(t("Arquivado à mão"))).toHaveCount(0);
  await expect(page.getByText(t("Vencido"))).toHaveCount(0);
  await page.goto("/informativos/arquivados");
  await expect(link(page, t("Arquivado à mão"))).toBeVisible();
  await expect(link(page, t("Vencido"))).toBeVisible();
});
