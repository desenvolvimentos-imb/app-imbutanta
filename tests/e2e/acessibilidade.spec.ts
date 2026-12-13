// CS-009: verificação automática de acessibilidade (WCAG A/AA) das telas desta funcionalidade
// com axe-core. Cobre contraste, rótulos, nomes de botões, idioma etc. Não substitui a
// revisão manual (leitor de tela, zoom), que continua no checklist do PR.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarAvisoDireto, haDias, limparAvisos } from "./ajuda/avisos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function verificar(page: import("@playwright/test").Page, descricao: string) {
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const resumo = resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
  expect(resumo, `Violações de acessibilidade em ${descricao}`).toEqual([]);

  // Mobile-first: nenhuma tela pode exigir rolagem horizontal no celular.
  const cabe = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(cabe, `Rolagem horizontal em ${descricao}`).toBe(true);
}

test("telas públicas", async ({ page }) => {
  for (const rota of ["/entrar", "/cadastrar", "/recuperar-senha"]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

test("telas de situação da conta", async ({ page }) => {
  await entrarCom(page, "pendente@teste.local");
  await verificar(page, "/aguardando-aprovacao");
  await page.context().clearCookies();

  await entrarCom(page, "recusado@teste.local");
  await verificar(page, "/cadastro-recusado");
});

// Funcionalidade 013: "Complete seu cadastro" nos dois modos (pendente sem dados: bloqueante; aprovada sem dados: adiável).
test("complete seu cadastro (bloqueante e adiável)", async ({ page }) => {
  await entrarCom(page, "pendente@teste.local");
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await verificar(page, "/completar-cadastro (bloqueante)");
  await page.context().clearCookies();

  await entrarCom(page, "incompleto1@teste.local");
  await expect(page).toHaveURL(/\/completar-cadastro/);
  await verificar(page, "/completar-cadastro (adiável)");
});

test("telas do app por papel", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  for (const rota of ["/inicio", "/aprovacoes", "/usuarios", "/conta"]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

// Funcionalidade 002 (ministérios): telas novas e ajustadas, como administrador e como líder.
const LOUVOR = "22222222-2222-2222-2222-222222222201";
const TEATRO = "22222222-2222-2222-2222-222222222203"; // desativado: mostra reativar e confirmar

test("telas de ministérios (administrador)", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  for (const rota of ["/ministerios", "/ministerios/novo", `/ministerios/${LOUVOR}`, `/ministerios/${TEATRO}`, "/meus-ministerios", "/aprovacoes"]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

test("telas de ministérios (líder e membro)", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const rota of ["/ministerios", `/ministerios/${LOUVOR}`, "/meus-ministerios", "/aprovacoes"]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
  await page.context().clearCookies();

  await entrarCom(page, "membro@teste.local");
  for (const rota of ["/ministerios", `/ministerios/${LOUVOR}`, "/meus-ministerios"]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

test("desativar pede confirmação acessível", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/ministerios/22222222-2222-2222-2222-222222222202/ajustes"); // Recepção (não desativa de fato)
  await page.getByRole("button", { name: "Desativar ministério" }).click();
  await expect(page.getByRole("button", { name: "Confirmar desativação" })).toBeVisible();
  await verificar(page, "confirmação de desativação");
});

// Funcionalidade 003 (escalas): telas novas, como líder (gestão) e como membro (escalado).
const ESCALA_PUBLICADA = "44444444-4444-4444-4444-444444444401"; // seed: Louvor, publicada
const ESCALA_RASCUNHO = "44444444-4444-4444-4444-444444444402"; // seed: Louvor, rascunho

test("telas de escalas (líder)", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const rota of [
    "/minhas-escalas", "/pedidos-de-troca",
    `/ministerios/${LOUVOR}`, `/ministerios/${LOUVOR}/escalas/nova`,
    `/ministerios/${LOUVOR}/escalas/${ESCALA_PUBLICADA}`, `/ministerios/${LOUVOR}/escalas/${ESCALA_RASCUNHO}`,
    `/ministerios/${LOUVOR}/equipe`, `/ministerios/${LOUVOR}/ajustes`, `/ministerios/${LOUVOR}/resultado`,
  ]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

test("telas de escalas (membro escalado)", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  for (const rota of ["/inicio", "/minhas-escalas", "/pedidos-de-troca", `/ministerios/${LOUVOR}`, `/ministerios/${LOUVOR}/escalas/${ESCALA_PUBLICADA}`]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

// Funcionalidade 004 (disponibilidade): telas novas, como líder (gestão) e como membro (responde).
const CONSULTA_ABERTA = "66666666-6666-6666-6666-666666666601"; // seed: Louvor, aberta
const CONSULTA_FECHADA = "66666666-6666-6666-6666-666666666602"; // seed: Louvor, fechada

test("telas de disponibilidade (líder), em 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await entrarCom(page, "lider@teste.local");
  for (const rota of [
    `/ministerios/${LOUVOR}/disponibilidade`, `/ministerios/${LOUVOR}/disponibilidade/nova`,
    `/ministerios/${LOUVOR}/disponibilidade/${CONSULTA_ABERTA}`, `/ministerios/${LOUVOR}/disponibilidade/${CONSULTA_FECHADA}`,
    "/disponibilidade", `/disponibilidade/${CONSULTA_ABERTA}`,
  ]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
  // A grade na outra visão (tabela) também precisa passar.
  await page.goto(`/ministerios/${LOUVOR}/disponibilidade/${CONSULTA_ABERTA}`);
  await page.getByRole("button", { name: "Tabela" }).click();
  await expect(page.getByRole("region", { name: "Grade de disponibilidade" })).toBeVisible();
  await verificar(page, "grade em tabela");
});

test("telas de disponibilidade (membro), em 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await entrarCom(page, "membro@teste.local");
  for (const rota of ["/inicio", "/disponibilidade", `/disponibilidade/${CONSULTA_ABERTA}`, `/disponibilidade/${CONSULTA_FECHADA}`]) {
    await page.goto(rota);
    await verificar(page, rota);
  }
});

// Funcionalidade 005 (geração de escalas do Louvor): telas novas em 360 px, com dados fictícios.
test("telas do Louvor (líder), em 360 px", async ({ page }) => {
  test.setTimeout(90_000);
  const { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } = await import("./ajuda/louvor");
  const c = await criarLouvorDeTeste(4);
  const [a, b, d] = c.pessoas;
  await c.admin.from("dados_pessoais").upsert([
    { perfil_id: a.id, sexo: "feminino" },
    { perfil_id: b.id, sexo: "feminino" },
    { perfil_id: d.id, sexo: "masculino" },
  ]);
  await darAptidoes(c.admin, a.id, [c.funcaoId("Ministro de Louvor"), c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Vocal"), c.funcaoId("Bateria")]);
  const domingos = domingosDoProximoMes().slice(0, 2);
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, {
    [a.id]: "DD", [b.id]: "DD", [d.id]: "DD",
  });

  await page.setViewportSize({ width: 360, height: 740 });
  await entrarCom(page, "lider@teste.local");
  const raiz = `/ministerios/${c.ministerioId}`;
  const base = `${raiz}/louvor`;
  for (const rota of [raiz, `${raiz}/equipe`, `${raiz}/ajustes`, `${base}/regras`, `${raiz}/resultado?visao=relatorio`, `${raiz}/resultado?visao=conferencia`, `${raiz}/resultado?visao=limitacoes`]) {
    await page.goto(rota);
    await verificar(page, rota);
  }

  // Gerar: passo 1, passo 2, conferir e resultado
  await page.goto(`${base}/gerar`);
  await verificar(page, "gerar (passo 1)");
  await page.goto(`${base}/gerar?consulta=${consulta.consultaId}`);
  await verificar(page, "gerar (passo 2)");
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await expect(page.getByRole("heading", { name: /Conferir antes de gerar/ })).toBeVisible();
  await verificar(page, "gerar (conferir)");
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText(/escalas? criadas? em rascunho/)).toBeVisible();
  await verificar(page, "gerar (resultado)");

  // Telas que dependem de geração feita
  for (const rota of [`${raiz}/resultado?visao=limitacoes`, `${raiz}/resultado?visao=relatorio`, `${raiz}/resultado?visao=conferencia`]) {
    await page.goto(rota);
    await verificar(page, `${rota} (com geração)`);
  }
});

// Funcionalidade 006 (regras editáveis do Louvor): telas novas em 360 px, com dados fictícios.
test("telas das regras do Louvor (líder), em 360 px", async ({ page }) => {
  test.setTimeout(150_000);
  const { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } = await import("./ajuda/louvor");
  const c = await criarLouvorDeTeste(3);
  const [a, b, d] = c.pessoas;
  await c.admin.from("dados_pessoais").upsert([
    { perfil_id: a.id, sexo: "feminino" },
    { perfil_id: b.id, sexo: "feminino" },
    { perfil_id: d.id, sexo: "masculino" },
  ]);
  await darAptidoes(c.admin, a.id, [c.funcaoId("Vocal"), c.funcaoId("Áudio")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Bateria")]);
  const domingos = domingosDoProximoMes().slice(0, 2);
  const consulta = await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, { [a.id]: "DD", [b.id]: "DD", [d.id]: "DD" });

  await page.setViewportSize({ width: 360, height: 740 });
  await entrarCom(page, "lider@teste.local");
  const base = `/ministerios/${c.ministerioId}/louvor/regras`;
  await page.goto(base);
  await verificar(page, "regras (sem edição)");
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  // Uma alteração para que a publicação e as diferenças tenham o que mostrar
  await page.goto(`${base}/editar/limite_mensal`);
  await page.getByLabel("Limite de participações por pessoa no mês").fill("3");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();

  for (const rota of [base, `${base}/editar/limite_mensal`, `${base}/editar/ordem_de_conflito`, `${base}/editar/elegibilidade`, `${base}/editar/vocal3_complementar`,
    `${base}/nova`, `${base}/nova?tipo=limite_participacoes%2Ffuncao`, `${base}/testar`, `${base}/testar?consulta=${consulta.consultaId}`,
    `${base}/publicar`, `${base}/historico`, `${base}/historico/1`, `${base}/exportar`, `${base}/importar`]) {
    await page.goto(rota);
    await verificar(page, rota);
  }

  // Resultado do teste e validação da importação (telas com conteúdo gerado)
  await page.goto(`${base}/testar?consulta=${consulta.consultaId}`);
  await expect(page.getByRole("checkbox").first()).toBeVisible();
  for (const caixa of await page.getByRole("checkbox").all()) await caixa.check();
  await page.getByRole("button", { name: "Testar as regras" }).click();
  await expect(page.getByText(/Este teste não criou escalas nem mudou nada/)).toBeVisible();
  await verificar(page, "testar (resultado)");

  await page.goto(`${base}/importar`);
  await page.getByLabel("Cole aqui o arquivo de regras devolvido pela IA").fill("{\"formato\": \"outro\"}");
  await page.getByRole("button", { name: "Validar" }).click();
  await expect(page.getByText("O arquivo tem problemas e não foi importado:")).toBeVisible();
  await verificar(page, "importar (erros)");

  // Erro de validação no formulário de regra
  await page.goto(`${base}/editar/limite_mensal`);
  await page.getByLabel("Limite de participações por pessoa no mês").fill("-1");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toBeVisible();
  await verificar(page, "editar regra (com erro)");

  // Aviso de consequência
  await page.goto(`${base}/editar/vocal3_complementar`);
  await page.getByLabel(/Regra ativa/).uncheck();
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("Esta mudança afrouxa uma regra obrigatória")).toBeVisible();
  await verificar(page, "editar regra (aviso de consequência)");
});

// Funcionalidade 007 (avisos): leitura, arquivados, gestão, formulário, visualização e os diálogos, em
// celular e em computador. Cada tela tem UM h1. A massa é criada aqui (não depende do seed).
test("telas de avisos (leitura e gestão), em celular e em computador", async ({ page }) => {
  await limparAvisos();
  const sufixo = `${Date.now()}`.slice(-6);
  const geral = await criarAvisoDireto({
    ministerioId: null, fixado: true, comImagem: true, titulo: `Culto especial ${sufixo}`, publicadoEm: haDias(2),
    texto: "Venha **participar**.\n\n- Café da tarde\n- Atividade para as crianças\n\nVeja https://exemplo.org/culto.",
  });
  await criarAvisoDireto({ ministerioId: LOUVOR, titulo: `Ensaio extra ${sufixo}`, publicadoEm: haDias(1) });
  const rascunho = await criarAvisoDireto({ ministerioId: LOUVOR, situacao: "rascunho", titulo: `Rascunho ${sufixo}` });
  await criarAvisoDireto({ ministerioId: null, situacao: "arquivado", publicadoEm: haDias(30), titulo: `Antigo ${sufixo}` });

  const comUmH1 = async (rota: string) => {
    await page.goto(rota);
    await expect(page.locator("h1"), `h1 em ${rota}`).toHaveCount(1);
    await verificar(page, rota);
  };

  // Leitor (membro do seed): lista, arquivados e leitura
  await entrarCom(page, "membro@teste.local");
  for (const rota of ["/inicio", "/avisos", "/avisos/arquivados", `/avisos/${geral}`]) await comUmH1(rota);
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const rota of ["/avisos", `/avisos/${geral}`]) await comUmH1(rota);
  await page.setViewportSize({ width: 412, height: 915 });
  await page.context().clearCookies();

  // Líder do Louvor: gestão, formulário, edição, visualização
  await entrarCom(page, "lider@teste.local");
  for (const rota of [
    "/avisos/gerenciar",
    "/avisos/gerenciar?situacao=rascunho",
    "/avisos/gerenciar/novo",
    `/avisos/gerenciar/${rascunho}`,
    `/avisos/gerenciar/${rascunho}/visualizar`,
  ]) await comUmH1(rota);
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const rota of ["/avisos/gerenciar", `/avisos/gerenciar/${rascunho}`]) await comUmH1(rota);
  await page.setViewportSize({ width: 412, height: 915 });

  // Erros do formulário e a barra do editor
  await page.goto("/avisos/gerenciar/novo");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Informe o título do aviso.").first()).toBeVisible();
  await verificar(page, "novo aviso (com erros)");
  await page.context().clearCookies();

  // Administrador: opção "público" e o diálogo de confirmação
  await entrarCom(page, "admin@teste.local");
  await page.goto("/avisos/gerenciar/novo");
  await page.getByLabel("Para quem é").selectOption("geral");
  await page.getByLabel("Público (visível na internet, sem login)").click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar" })).toBeFocused();
  await verificar(page, "diálogo de público");
});

// Funcionalidade 010 (estudos): lista, arquivados, leitura (com texto, vídeo e fotos, e com a ampliação ABERTA), gestão, o
// editor com um bloco de cada tipo, a edição e a prévia, em celular e em computador. Cada tela tem UM h1, os títulos não
// pulam nível, os botões dos blocos têm nome acessível único, os alvos têm ao menos 44 px e o foco aparece.
test("telas de estudos (leitura, gestão e editor), em celular e em computador", async ({ page }) => {
  const { criarEstudoDireto, limparEstudos } = await import("./ajuda/estudos");
  await limparEstudos();
  const sufixo = `${Date.now()}`.slice(-6);
  const completo = (
    await criarEstudoDireto({
      escopo: null,
      titulo: `Estudo completo ${sufixo}`,
      capa: "Capa do estudo completo",
      publicadoEm: haDias(2),
      blocos: [
        { tipo: "texto", texto: "## Introdução\n\nTexto com **negrito**, *itálico* e um [link](https://exemplo.org).\n\n- item um\n- item dois" },
        { tipo: "video", comPrevia: true, videoTitulo: "Vídeo do estudo" },
        { tipo: "fotos", fotos: [{ descricao: "Primeira foto", legenda: "Legenda 1" }, { descricao: "Segunda foto" }, { descricao: "Terceira foto" }] },
      ],
    })
  ).id;
  await criarEstudoDireto({ escopo: null, estado: "arquivado", publicadoEm: haDias(30), titulo: `Estudo antigo ${sufixo}` });
  const rascunho = (await criarEstudoDireto({ escopo: LOUVOR, estado: "rascunho", titulo: `Rascunho de estudo ${sufixo}` })).id;

  const comUmH1 = async (rota: string) => {
    await page.goto(rota);
    await expect(page.locator("h1"), `h1 em ${rota}`).toHaveCount(1);
    // os títulos não pulam nível (h1 → h2 → h3)
    const niveis = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((hs) => hs.map((h) => Number(h.tagName.slice(1))));
    niveis.forEach((n, i) => {
      if (i > 0) expect(n, `títulos fora de ordem em ${rota}: ${niveis.join(",")}`).toBeLessThanOrEqual(niveis[i - 1] + 1);
    });
    await verificar(page, rota);
  };

  // Leitor (membro do seed): lista, arquivados e leitura; depois a foto ampliada
  await entrarCom(page, "membro@teste.local");
  for (const rota of ["/estudos", "/estudos/arquivados", `/estudos/${completo}`]) await comUmH1(rota);
  await page.getByRole("button", { name: /Primeira foto/ }).click();
  await expect(page.getByRole("dialog", { name: "Foto ampliada" })).toBeVisible();
  await verificar(page, "foto ampliada");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const rota of ["/estudos", `/estudos/${completo}`]) await comUmH1(rota);
  await page.getByRole("button", { name: /Segunda foto/ }).click();
  await expect(page.getByRole("dialog", { name: "Foto ampliada" })).toBeVisible();
  await verificar(page, "foto ampliada (computador)");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 412, height: 915 });
  await page.context().clearCookies();

  // Líder do Louvor: gestão, editor com um bloco de cada tipo, edição e prévia
  await entrarCom(page, "lider@teste.local");
  for (const rota of ["/estudos/gerenciar", "/estudos/gerenciar?situacao=rascunho", `/estudos/gerenciar/${rascunho}`, `/estudos/gerenciar/${rascunho}/visualizar`]) await comUmH1(rota);

  await page.goto("/estudos/gerenciar/novo");
  await page.getByRole("button", { name: "Adicionar texto" }).click();
  await page.getByRole("button", { name: "Adicionar vídeo" }).click();
  await page.getByRole("button", { name: "Adicionar fotos" }).click();
  await expect(page.locator("h1")).toHaveCount(1);
  await verificar(page, "novo estudo (um bloco de cada tipo)");
  // nomes acessíveis únicos para Subir, Descer e Remover de cada bloco
  for (const acao of ["Subir", "Descer", "Remover"]) {
    const nomes = await page.getByRole("button", { name: new RegExp(`^${acao} bloco \\d`) }).evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label")));
    expect(nomes, `nomes de ${acao}`).toHaveLength(3);
    expect(new Set(nomes).size, `nomes de ${acao} repetidos`).toBe(3);
  }
  // alvos de toque de pelo menos 44 px nos botões e campos do editor
  const pequenos = await page.locator("main button:visible, main input:not(.sr-only):visible, main textarea:visible, main select:visible").evaluateAll((els) =>
    els.map((e) => ({ nome: e.getAttribute("aria-label") ?? e.textContent?.trim() ?? e.id, altura: e.getBoundingClientRect().height })).filter((e) => e.altura < 43.5),
  );
  expect(pequenos, "alvos menores que 44 px").toEqual([]);
  // o foco aparece (contorno visível) ao navegar pelo teclado
  await page.getByRole("button", { name: "Adicionar texto" }).focus();
  await page.keyboard.press("Tab");
  const contorno = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineWidth);
  expect(contorno, "contorno do foco").not.toBe("0px");

  // erros do formulário
  await page.goto("/estudos/gerenciar/novo");
  await page.getByLabel("Título", { exact: true }).fill("Só o título");
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await verificar(page, "novo estudo (com erro)");
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const rota of ["/estudos/gerenciar", `/estudos/gerenciar/${rascunho}`]) await comUmH1(rota);
  await page.setViewportSize({ width: 412, height: 915 });
});

// Funcionalidade 011 (quiz): bloco no estudo (sem e com tentativas), responder (pergunta, revisão e resultado com acerto e erro),
// cartão e editor na gestão (rascunho, publicado e com erros) e a prévia, em celular (360 px) e computador. UM h1 por tela, títulos em
// ordem, alvos de 44 px, nomes únicos de Subir/Descer/Remover, sem rolagem horizontal, acerto e erro SEM depender de cor, e o percurso de
// responder só com o teclado.
test("telas do quiz (leitura, resposta, gestão e prévia), em celular e em computador", async ({ page }) => {
  const { criarEstudoDireto, limparEstudos } = await import("./ajuda/estudos");
  const { criarPessoa } = await import("./ajuda/avisos");
  const { criarQuizDireto, criarTentativaDireta, limparQuizzes } = await import("./ajuda/quiz");
  await limparEstudos();
  await limparQuizzes();
  const sufixo = `${Date.now()}`.slice(-8);
  const adm = await criarPessoa("AdmQuiz", sufixo, { administrador: true });
  const leitor = await criarPessoa("LeitorQuiz", sufixo);
  const comQuiz = await criarEstudoDireto({ escopo: null, titulo: `Estudo com quiz ${sufixo}` });
  const quiz = await criarQuizDireto({ estudoId: comQuiz.id, rotulo: "A11y" });
  const emRascunho = await criarEstudoDireto({ escopo: null, titulo: `Estudo de rascunho ${sufixo}` });
  await criarQuizDireto({ estudoId: emRascunho.id, estado: "rascunho", rotulo: "Rasc" });
  const semQuiz = await criarEstudoDireto({ escopo: null, titulo: `Estudo sem quiz ${sufixo}` });

  const comUmH1 = async (rota: string) => {
    await page.goto(rota);
    await expect(page.locator("h1"), `h1 em ${rota}`).toHaveCount(1);
    const niveis = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((hs) => hs.map((h) => Number(h.tagName.slice(1))));
    niveis.forEach((n, i) => {
      if (i > 0) expect(n, `títulos fora de ordem em ${rota}: ${niveis.join(",")}`).toBeLessThanOrEqual(niveis[i - 1] + 1);
    });
    await verificar(page, rota);
  };
  const alvosGrandes = async (descricao: string, seletor: string) => {
    const alturas = await page.locator(seletor).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height).filter((h) => h > 0));
    expect(alturas.length, `nenhum alvo visível em ${descricao}`).toBeGreaterThan(0);
    for (const caixa of alturas) {
      expect(caixa, `alvo pequeno em ${descricao}`).toBeGreaterThanOrEqual(44);
    }
  };

  // ---- Leitor, celular de 360 px ----
  await entrarCom(page, leitor.email);
  await page.setViewportSize({ width: 360, height: 800 });
  await comUmH1(`/estudos/${comQuiz.id}`); // bloco sem tentativa
  await comUmH1(`/estudos/${semQuiz.id}`);
  await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos: 2, total: 3, versao: quiz.versao });
  await comUmH1(`/estudos/${comQuiz.id}`); // bloco com última e melhor
  await alvosGrandes("bloco do quiz", '[data-barra-de-acao] a, [data-testid="bloco-quiz"] a'); // o "Fazer quiz" mora na barra de ação (021)

  // Pergunta, revisão e resultado — só com o teclado (nenhum clique do mouse).
  await comUmH1(`/estudos/${comQuiz.id}/quiz`);
  await alvosGrandes("alternativas", 'label:has(input[type="radio"])'); // a opção inteira é a área de toque (021)
  const escolher = async (n: number, p: number) => {
    const r = page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${p} (A11y)` });
    // Com o login por atalho a tela abre mais rápido que a hidratação do React: um Space antes disso é descartado.
    // Repete foco + Space até marcar (idempotente: Space num radio já marcado o mantém marcado).
    await expect(async () => {
      await r.focus({ timeout: 3000 });
      await page.keyboard.press("Space");
      await expect(r).toBeChecked({ timeout: 1500 });
    }).toPass({ timeout: 15_000, intervals: [250, 500, 1000] });
  };
  const botao = async (nome: string | RegExp) => {
    const b = page.getByRole("button", { name: nome });
    await b.focus();
    await page.keyboard.press("Enter");
  };
  await escolher(2, 1);
  await botao("Próxima");
  await escolher(3, 2);
  await botao("Próxima");
  await escolher(2, 3); // errada de propósito (a certa é a 1)
  await botao("Revisar e enviar");
  await verificar(page, "revisão do quiz");
  await botao(/^Enviar/);
  await expect(page.getByText("Você acertou 2 de 3")).toBeVisible();
  await expect(page.getByText(/Acertou/).first()).toBeVisible();
  await expect(page.getByText(/Errou/).first()).toBeVisible();
  // O acerto e o erro têm texto E ícone desenhado (não só cor): a etiqueta traz o texto e um SVG decorativo.
  await expect(page.getByText("Acertou", { exact: true }).first().locator("svg[aria-hidden='true']")).toHaveCount(1);
  await expect(page.getByText("Errou", { exact: true }).first().locator("svg[aria-hidden='true']")).toHaveCount(1);
  await verificar(page, "resultado do quiz");
  await page.setViewportSize({ width: 1280, height: 800 });
  await verificar(page, "resultado do quiz (computador)");

  // ---- Gestão ----
  await page.context().clearCookies();
  await entrarCom(page, adm.email);
  await page.setViewportSize({ width: 360, height: 800 });
  await comUmH1(`/estudos/gerenciar/${comQuiz.id}`); // cartão com quiz publicado
  await comUmH1(`/estudos/gerenciar/${comQuiz.id}/quiz`); // editor somente leitura
  await comUmH1(`/estudos/gerenciar/${comQuiz.id}/quiz/previa`);
  await comUmH1(`/estudos/gerenciar/${emRascunho.id}/quiz`); // editor em rascunho
  const nomes = await page.getByRole("button", { name: /^(Subir|Descer|Remover)/ }).evaluateAll((bs) => bs.map((b) => (b.textContent ?? "").trim()));
  expect(new Set(nomes).size, `nomes repetidos nos botões do editor: ${nomes.join(" | ")}`).toBe(nomes.length);
  await alvosGrandes("editor", "button:not(#next-logo)"); // o botão do Next Dev Tools só existe em desenvolvimento
  // Editor com erros: um quiz novo, tenta publicar vazio.
  await page.goto(`/estudos/gerenciar/${semQuiz.id}/quiz`);
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByTestId("resumo-erros")).toBeVisible();
  await verificar(page, "editor com erros");
  await page.setViewportSize({ width: 1280, height: 800 });
  await comUmH1(`/estudos/gerenciar/${emRascunho.id}/quiz`);
  await comUmH1(`/estudos/gerenciar/${comQuiz.id}`);
});
