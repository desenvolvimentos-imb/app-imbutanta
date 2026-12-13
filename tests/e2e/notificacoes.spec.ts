// 015: sino e tela "Notificações" ponta a ponta (celular). As notificações são criados direto no banco local (a criação por acontecimentos é provada nos testes do banco).
// As pessoas são fictícias e criadas aqui.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarPessoaComEscalaSemResposta, criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

type Linha = { perfil_id: string; categoria: string; tipo: string; dados: object; link: string; chave: string; criado_em: string; lido_em?: string | null; resolvido_em?: string | null };

/** `n` notificações de aviso, o mais novo há `inicio` minutos e cada um 1 minuto mais antigo que o anterior. */
function notificacoesDeAviso(perfil: string, n: number, inicio = 1, prefixo = "inf"): Linha[] {
  return Array.from({ length: n }, (_, i) => ({
    perfil_id: perfil,
    categoria: "avisos",
    tipo: "aviso_novo",
    dados: { titulo: `Aviso ${prefixo} ${i + 1}` },
    link: "/avisos",
    chave: `e2e:${prefixo}:${perfil}:${i}`,
    criado_em: new Date(Date.now() - (inicio + i) * 60_000).toISOString(),
  }));
}

async function inserir(linhas: Linha[]) {
  const { error } = await clienteAdmin().from("notificacoes").insert(linhas);
  if (error) throw error;
}

test("o sino mostra o número de não lidos, '9+' acima de nove e um rótulo para leitor de tela", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Sino");
  await inserir(notificacoesDeAviso(pessoa.id, 3));
  await entrarCom(page, pessoa.email);
  const sino = page.getByRole("link", { name: "Notificações, 3 não lidas" });
  await expect(sino).toBeVisible();
  await expect(sino.getByTestId("sino-numero")).toHaveText("3");
  const caixa = await sino.boundingBox();
  expect(caixa!.width).toBeGreaterThanOrEqual(44);
  expect(caixa!.height).toBeGreaterThanOrEqual(44);

  await inserir(notificacoesDeAviso(pessoa.id, 7, 10, "mais"));
  await page.reload();
  await expect(page.getByRole("link", { name: "Notificações, 10 não lidas" }).getByTestId("sino-numero")).toHaveText("9+");
});

test("sem notificações o sino não mostra número e a tela diz que não há nada por enquanto", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Vazio");
  await entrarCom(page, pessoa.email);
  const sino = page.getByRole("link", { name: "Notificações, nenhuma não lida" });
  await expect(sino).toBeVisible();
  await expect(sino.getByTestId("sino-numero")).toHaveCount(0);
  await sino.click();
  await expect(page).toHaveURL(/\/notificacoes$/);
  await expect(page.getByRole("heading", { level: 1, name: "Notificações" })).toBeVisible();
  await expect(page.getByText("Nenhuma notificação por enquanto.")).toBeVisible();
  await page.getByRole("button", { name: "Não lidas" }).click();
  await expect(page.getByText("Você não tem notificações novas.")).toBeVisible();
});

test("a lista vai do mais recente ao mais antigo, agrupada por dia, com a situação em texto", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Lista");
  // Meio-dia de ontem em São Paulo (e não "26 h atrás", que cai em anteontem entre 0h e 2h): o agrupamento por dia depende do fuso.
  const horaAgora = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false }).format(new Date()));
  const ontem = new Date(Date.now() - (horaAgora + 12) * 3_600_000).toISOString();
  await inserir([
    ...notificacoesDeAviso(pessoa.id, 2),
    { perfil_id: pessoa.id, categoria: "avisos", tipo: "aviso_novo", dados: { titulo: "Antigo" }, link: "/avisos", chave: "e2e:antigo", criado_em: ontem, lido_em: ontem },
    {
      perfil_id: pessoa.id, categoria: "escalas_trocas", tipo: "escala_incluida", dados: { evento: "Culto de teste" }, link: "/minhas-escalas", chave: "e2e:resolvido",
      criado_em: new Date(Date.now() - 5 * 60_000).toISOString(), resolvido_em: new Date().toISOString(),
    },
  ]);
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  await expect(page.getByRole("heading", { level: 2, name: "Hoje" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Ontem" })).toBeVisible();
  const textos = await page.locator("main li").allInnerTexts();
  expect(textos[0]).toContain("Aviso inf 1");
  expect(textos[1]).toContain("Aviso inf 2");
  expect(textos[2]).toContain("Você foi escalado(a)");
  expect(textos[3]).toContain("Antigo");
  await expect(page.getByText("Nova", { exact: true })).toHaveCount(2);
  await expect(page.getByText("Resolvida")).toBeVisible();
  await expect(page.getByText("Lida", { exact: true })).toBeVisible();
  await expect(page.getByText("Escalas e trocas").first()).toBeVisible();
  await semRolagemHorizontal(page, "/notificacoes (celular)");
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});

test("o filtro 'Não lidas' esconde lidos e resolvidos", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Filtro");
  const agora = new Date().toISOString();
  await inserir([
    ...notificacoesDeAviso(pessoa.id, 1),
    { perfil_id: pessoa.id, categoria: "avisos", tipo: "aviso_novo", dados: { titulo: "Já lido" }, link: "/avisos", chave: "e2e:lido", criado_em: agora, lido_em: agora },
    { perfil_id: pessoa.id, categoria: "escalas_trocas", tipo: "escala_incluida", dados: { evento: "Resolvida" }, link: "/minhas-escalas", chave: "e2e:res", criado_em: agora, resolvido_em: agora },
  ]);
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  await expect(page.getByRole("button", { name: "Todas", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Não lidas" }).click();
  await expect(page).toHaveURL(/filtro=nao_lidos/);
  await expect(page.getByRole("button", { name: "Não lidas" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Aviso inf 1")).toBeVisible();
  await expect(page.getByText("Já lido")).toHaveCount(0);
  await expect(page.getByText("Resolvida")).toHaveCount(0);
});

test("abrir uma notificação o marca como lido, leva à tela relacionada e baixa o sino", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Abrir");
  await inserir(notificacoesDeAviso(pessoa.id, 2));
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  await expect(page.getByRole("link", { name: "Notificações, 2 não lidas" })).toBeVisible();
  await page.getByRole("link", { name: /Aviso inf 1/ }).click();
  await expect(page).toHaveURL(/\/avisos$/);
  await expect(page.getByRole("link", { name: "Notificações, 1 não lida" })).toBeVisible();
});

test("marcar todos como lidos zera o sino e desabilita a ação", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Todas");
  await inserir(notificacoesDeAviso(pessoa.id, 4));
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  const marcar = page.getByRole("button", { name: "Marcar todas como lidas" });
  await expect(marcar).toBeEnabled();
  await marcar.click();
  await expect(marcar).toBeDisabled();
  await expect(page.getByText("Nova", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Notificações, nenhuma não lida" })).toBeVisible();
});

test("são 20 por página e 'Carregar mais' traz o resto, sem repetir", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Paginas");
  await inserir(notificacoesDeAviso(pessoa.id, 21));
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  const itens = page.locator("main li");
  await expect(itens).toHaveCount(20);
  await page.getByRole("button", { name: "Carregar mais" }).click();
  await expect(itens).toHaveCount(21);
  await expect(page.getByRole("button", { name: "Carregar mais" })).toHaveCount(0);
  await expect(page.getByText("Aviso inf 21")).toHaveCount(1);
});

test("notificação que já não está disponível mostra a tela padrão de 'não disponível'", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Retirado");
  const admin = clienteAdmin();
  // Notificação de um ministério de que a pessoa NÃO participa (como quem saiu dele): some da lista e a tentativa de abrir cai na tela padrão.
  const { data: m } = await admin.from("ministerios").insert({ nome: `Teste Notificação ${Date.now()}`, descricao: "" }).select("id").single();
  const { data: notificacao, error } = await admin
    .from("notificacoes")
    .insert({ perfil_id: pessoa.id, categoria: "escalas_trocas", tipo: "escala_incluida", dados: {}, link: "/minhas-escalas", ministerio_id: m!.id, chave: "e2e:saiu" })
    .select("id")
    .single();
  if (error) throw error;
  await entrarCom(page, pessoa.email);
  await page.goto(`/notificacoes/${notificacao!.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Notificação não disponível" })).toBeVisible();
  await page.goto("/notificacoes");
  await expect(page.getByText("Nenhuma notificação por enquanto.")).toBeVisible();
  await admin.from("notificacoes").delete().eq("id", notificacao!.id);
  await admin.from("ministerios").delete().eq("id", m!.id);
});

test("a tela inicial continua mostrando as pendências, mesmo com notificações", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Pendencia");
  await inserir(notificacoesDeAviso(pessoa.id, 2));
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await expect(page.getByText(/escalas? esperando sua resposta/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /^Notificações, \d+ não lidas?$/ })).toBeVisible();
});
