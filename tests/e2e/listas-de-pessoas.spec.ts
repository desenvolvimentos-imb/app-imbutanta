// 022: listas de pessoas compactas, no celular. Um ministério com 60 pessoas deve continuar fácil de ler e de usar: linhas compactas,
// busca, filtro, "Mostrar mais", folha de ações (Esc devolve o foco), sem rolagem lateral e sem dar poder a quem não tem.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarMinisterioGrande, type MinisterioGrande } from "./ajuda/ministerio-grande";
import { entrarCom } from "./ajuda/login";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { criarPessoa as criarPessoaDisp, prepararMinisterio } from "./ajuda/disponibilidade";
import { criarLouvorDeTeste } from "./ajuda/louvor";

let grande: MinisterioGrande;

test.beforeAll(async () => {
  grande = await criarMinisterioGrande(60);
});

async function semRolagemLateral(page: Page) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sobra).toBeLessThanOrEqual(0);
}

test("líder vê 20 linhas compactas, busca quem está depois delas e usa 'Mostrar mais'", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}`);
  await expect(page.getByRole("heading", { name: /Participantes \(61\)/ })).toBeVisible();

  const lista = page.getByRole("list", { name: "Participantes" });
  await expect(lista.getByRole("listitem")).toHaveCount(20);
  await expect(page.getByRole("status").filter({ hasText: "Mostrando 20 de 61" })).toBeVisible();
  await semRolagemLateral(page);

  // A busca vale para TODAS as pessoas, não só para as 20 exibidas.
  const alvo = grande.pessoas[59].nome;
  await page.getByLabel("Buscar nos participantes").fill(alvo.toUpperCase());
  await expect(lista.getByRole("listitem")).toHaveCount(1);
  await page.getByLabel("Buscar nos participantes").fill("");

  await page.getByRole("button", { name: "Mostrar mais pessoas" }).click();
  await expect(lista.getByRole("listitem")).toHaveCount(40);
});

test("filtro 'Líderes' mostra só líderes; busca sem resultado oferece limpar", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}`);
  const lista = page.getByRole("list", { name: "Participantes" });

  await page.getByRole("button", { name: "Líderes", exact: true }).click();
  await expect(page.getByRole("button", { name: "Líderes", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(lista.getByRole("listitem")).toHaveCount(3); // Lucas + 2 líderes de teste

  await page.getByLabel("Buscar nos participantes").fill("zzzzzz");
  await expect(page.getByText("Ninguém corresponde à busca ou ao filtro.")).toBeVisible();
  await page.getByRole("button", { name: "Limpar busca e filtro" }).click();
  await expect(lista.getByRole("listitem")).toHaveCount(20);
});

test("'Ações' abre a folha com as ações de hoje; Esc fecha e devolve o foco ao botão", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}`);
  const pessoa = grande.pessoas[5].nome;
  await page.getByLabel("Buscar nos participantes").fill(pessoa);
  const abrir = page.getByRole("button", { name: `Ações de ${pessoa}` });
  await abrir.click();

  const folha = page.getByRole("dialog", { name: pessoa });
  await expect(folha.getByRole("button", { name: `Promover ${pessoa} a líder` })).toBeVisible();
  await expect(folha.getByRole("button", { name: `Remover ${pessoa}` })).toBeVisible();
  await semRolagemLateral(page);

  await page.keyboard.press("Escape");
  await expect(folha).toBeHidden();
  await expect(abrir).toBeFocused();
});

test("promover pela folha atualiza o papel; remover pede confirmação", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}`);
  const pessoa = grande.pessoas[7].nome;
  await page.getByLabel("Buscar nos participantes").fill(pessoa);
  await page.getByRole("button", { name: `Ações de ${pessoa}` }).click();
  await page.getByRole("button", { name: `Promover ${pessoa} a líder` }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("list", { name: "Participantes" }).getByRole("listitem").filter({ hasText: pessoa })).toContainText("Líder");

  await page.getByRole("button", { name: `Ações de ${pessoa}` }).click();
  await page.getByRole("button", { name: `Remover ${pessoa}` }).click();
  await expect(page.getByRole("button", { name: `Confirmar remoção: ${pessoa}` })).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await page.keyboard.press("Escape");
});

test("participante comum vê a lista, mas sem 'Ações' nem contato", async ({ page }) => {
  const admin = clienteAdmin();
  const { data } = await admin.from("perfis").select("email").eq("id", grande.pessoas[30].id).single();
  await entrarCom(page, data!.email);
  await page.goto(`/ministerios/${grande.id}`);
  await expect(page.getByRole("heading", { name: /Participantes \(61\)/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Ações de/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Promover|Rebaixar|Remover/ })).toHaveCount(0);
  await expect(page.getByLabel("Buscar nos participantes")).toBeVisible();
  await semRolagemLateral(page);
});

test("Meus ministérios: o cartão resume a equipe e tem o mesmo tamanho com 3 ou 60 pessoas", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/meus-ministerios");
  const cartaoGrande = page.getByRole("region", { name: grande.nome });
  await expect(cartaoGrande).toContainText("61 pessoas");
  await expect(cartaoGrande).toContainText(/e mais \d+/); // só 2 nomes de líder; o resto vira "e mais N"
  await expect(cartaoGrande).not.toContainText(grande.pessoas[10].nome);
  const cartaoLouvor = page.getByRole("region", { name: "Louvor", exact: true });
  const alturaGrande = (await cartaoGrande.boundingBox())!.height;
  const alturaLouvor = (await cartaoLouvor.boundingBox())!.height;
  expect(Math.abs(alturaGrande - alturaLouvor)).toBeLessThanOrEqual(24); // a descrição pode diferir; as pessoas não
  await semRolagemLateral(page);

  // O cartão leva à página do ministério, onde a lista completa está.
  await page.getByRole("link", { name: `Abrir ${grande.nome}` }).click();
  await expect(page).toHaveURL(new RegExp(`/ministerios/${grande.id}`));
});

// Usa uma conta do seed (Marta Membro): a consulta de Usuários devolve até 1000 contas por ordem de nome e o banco de teste acumula muitas.
test("Usuários (administrador): linhas compactas, busca e folha com as ações", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  const aprovados = page.getByRole("list", { name: "Aprovados" });
  await expect(aprovados.getByRole("listitem")).toHaveCount(20);
  await page.getByRole("region", { name: /^Aprovados/ }).getByRole("searchbox", { name: "Buscar pessoa por nome" }).fill("Marta Membro");
  await expect(aprovados.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: `Ações de ${"Marta Membro"}` }).click();
  const folha = page.getByRole("dialog", { name: "Marta Membro" });
  await expect(folha.getByLabel(`Papel de ${"Marta Membro"}`, { exact: true })).toBeVisible();
  await expect(folha.getByRole("button", { name: `Alterar papel de ${"Marta Membro"}` })).toBeVisible();
  await expect(folha.getByRole("button", { name: `Remover acesso de ${"Marta Membro"}` })).toBeVisible();
  await page.keyboard.press("Escape");
  await semRolagemLateral(page);
});

test("Funções e aptidões e Sexo do Louvor: lista com busca e 'Mostrar mais'", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}/funcoes`);
  const aptidoes = page.getByRole("list", { name: "Participantes e aptidões" });
  await expect(aptidoes.getByRole("listitem")).toHaveCount(10);
  await page.getByRole("button", { name: "Mostrar mais participantes" }).click();
  await expect(aptidoes.getByRole("listitem")).toHaveCount(20);
  await semRolagemLateral(page);
});

test("as telas de lista passam no axe", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const rota of [`/ministerios/${grande.id}`, "/meus-ministerios"]) {
    await page.goto(rota);
    await page.getByRole("heading", { level: 1 }).waitFor();
    const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${rota}`).toEqual([]);
  }
});

test("Usuários, aprovações e Funções e aptidões passam no axe e não rolam de lado (administrador)", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  for (const rota of ["/usuarios", "/aprovacoes", `/ministerios/${grande.id}/funcoes`, `/ministerios/${grande.id}/louvor/cadastros`]) {
    await page.goto(rota);
    await page.getByRole("heading", { level: 1 }).waitFor();
    const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${rota}`).toEqual([]);
    await semRolagemLateral(page);
  }
});

test("a folha de ações aberta passa no axe", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}`);
  await page.getByRole("button", { name: `Ações de ${grande.pessoas[2].nome}` }).click();
  await page.getByRole("dialog").waitFor();
  const resultado = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
});

// ---------- Convergência (T035 a T037) ----------

test("cadastros pendentes: 10 cartões, busca e 'Mostrar mais cadastros' (administrador)", async ({ page }) => {
  const admin = clienteAdmin();
  const marca = `${Date.now()}`.slice(-6);
  const nomes: string[] = [];
  for (let i = 0; i < 12; i++) {
    const nome = `Pendente Fila ${String(i).padStart(2, "0")} ${marca}`;
    const { error } = await admin.auth.admin.createUser({
      email: emailNovo(`fila${i}`), password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome },
    });
    if (error) throw error;
    nomes.push(nome);
  }
  await entrarCom(page, "admin@teste.local");
  await page.goto("/aprovacoes");
  const fila = page.getByRole("list", { name: "Cadastros pendentes" });
  await expect(fila.getByRole("listitem")).toHaveCount(10);
  await page.getByRole("button", { name: "Mostrar mais cadastros" }).click();
  expect(await fila.getByRole("listitem").count()).toBeGreaterThan(10);
  await page.getByRole("searchbox", { name: "Buscar cadastro por nome" }).fill(nomes[11]);
  await expect(fila.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("button", { name: `Aprovar ${nomes[11]}` })).toBeVisible();
  await semRolagemLateral(page);
});

test("respostas de disponibilidade: a lista de preencher tem busca e 'Mostrar mais pessoas'", async ({ page }) => {
  const m = await prepararMinisterio({ datas: [{ dias: 10 }, { dias: 17 }] });
  const admin = clienteAdmin();
  const extras = [];
  for (let i = 0; i < 12; i++) extras.push(await criarPessoaDisp(`Resp${String(i).padStart(2, "0")}`, m.sufixo));
  await admin.from("participacoes_ministerio").insert(extras.map((p) => ({ ministerio_id: m.ministerioId, perfil_id: p.id, papel: "participante" })));

  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${m.ministerioId}/disponibilidade/${m.consultaId}`);
  const lista = page.getByRole("list", { name: "Preencher ou corrigir respostas" });
  await expect(lista.getByRole("listitem")).toHaveCount(10);
  await page.getByRole("button", { name: "Mostrar mais pessoas" }).click();
  await expect(lista.getByRole("listitem")).toHaveCount(15); // 12 extras + Ana, Bia e Lucas
  await page.getByRole("searchbox", { name: "Buscar pessoa por nome" }).fill(extras[11].nome);
  await expect(lista.getByRole("listitem")).toHaveCount(1);
  await semRolagemLateral(page);
});

test("sexo dos participantes do Louvor: busca e 'Mostrar mais pessoas'", async ({ page }) => {
  const c = await criarLouvorDeTeste(22);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/cadastros`);
  const lista = page.getByRole("list", { name: "Sexo dos participantes" });
  await expect(lista.getByRole("listitem")).toHaveCount(20);
  await page.getByRole("button", { name: "Mostrar mais pessoas" }).click();
  await expect(lista.getByRole("listitem")).toHaveCount(23); // 22 pessoas + Lucas
  await page.getByRole("searchbox", { name: "Buscar pessoa por nome" }).fill(c.pessoas[21].nome);
  await expect(lista.getByRole("listitem")).toHaveCount(1);
  await semRolagemLateral(page);
});

test("tocar fora da folha de ações a fecha e devolve o foco; a seção é bem mais baixa que uma pilha de cartões", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}`);
  const pessoa = grande.pessoas[1].nome;
  await page.getByLabel("Buscar nos participantes").fill(pessoa);
  const abrir = page.getByRole("button", { name: `Ações de ${pessoa}` });
  await abrir.click();
  const folha = page.getByRole("dialog", { name: pessoa });
  await expect(folha).toBeVisible();
  await page.mouse.click(200, 40); // no fundo escurecido, acima da folha
  await expect(folha).toBeHidden();
  await expect(abrir).toBeFocused();

  // SC-002: 20 linhas compactas ocupam no máximo ~30% da altura de 61 cartões de pessoa (≥ 120 px cada).
  await page.getByLabel("Buscar nos participantes").fill("");
  const lista = page.getByRole("list", { name: "Participantes" });
  const altura = (await lista.boundingBox())!.height;
  expect(altura).toBeLessThan(61 * 120 * 0.3 + 200);
});
