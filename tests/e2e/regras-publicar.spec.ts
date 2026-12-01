// T063 (006, História 4): publicar a versão em edição (nova versão numerada, vigente), versão com erros que
// não publica, aviso de "sem alterações", aviso de "a base mudou", e a geração registrando a versão das
// regras. Celular emulado, só pessoas fictícias.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarConsultaDeTeste, criarLouvorDeTeste, darAptidoes, domingosDoProximoMes } from "./ajuda/louvor";

/** Começa a edição e muda o limite mensal para `valor` (a versão em edição passa a ter 1 regra alterada). */
async function editarLimite(page: Page, ministerioId: string, valor: string) {
  await page.goto(`/ministerios/${ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ }).click();
  await page.getByLabel("Limite de participações por pessoa no mês").fill(valor);
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();
}

test("publicar com nota: vira a versão 2, vigente, e a edição some", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await editarLimite(page, c.ministerioId, "3");

  await page.getByRole("link", { name: "Publicar as regras" }).click();
  await expect(page.getByRole("heading", { name: "O que muda em relação à versão 1" })).toBeVisible();
  await expect(page.getByText("limite de participações por pessoa no mês: de 2 para 3")).toBeVisible();
  await page.getByLabel(/Nota da publicação/).fill("Limite passa a três");
  await expect(page.getByText(/19 de 300 caracteres/)).toBeVisible();
  await page.getByRole("button", { name: "Publicar", exact: true }).click();

  await expect(page.getByText(/Versão 2 publicada\. A geração e a conferência já usam as novas regras\./)).toBeVisible();
  await expect(page.getByText("Limite passa a três")).toBeVisible();
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await expect(page.getByText(/Regras: versão 2, de /)).toBeVisible();
  await expect(page.getByText(/Nada em edição/)).toBeVisible();
  await expect(page.getByText(/O limite é de três participações por pessoa no mês/)).toBeVisible();
  // A conferência já usa a versão nova
  await page.goto(`/ministerios/${c.ministerioId}/louvor/conferencia`);
  await expect(page.getByText(/Regras: versão 2, de /)).toBeVisible();
});

test("versão com erros não publica e lista os erros", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  const { data: v } = await c.admin.from("versoes_regras").select("id").eq("ministerio_id", c.ministerioId).is("numero", null).single();
  await c.admin.from("regras_ministerio").update({ parametros: { escopo: "pessoa", preferido: -1, pode_ultrapassar_para: [] } }).eq("versao_id", v!.id).eq("codigo", "limite_mensal");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/publicar`);
  await expect(page.getByText(/tem erros e não pode ser publicada/)).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Corrija estes pontos" })).toContainText("informe um número de 0 a 10");
  await expect(page.getByRole("button", { name: "Publicar", exact: true })).toHaveCount(0);
});

test("sem alterações: avisa e só publica com confirmação", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/publicar`);
  await expect(page.getByText("Não há alterações em relação à versão vigente.")).toBeVisible();
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText(/não há alterações\. Publicar criaria uma nova versão sem nenhuma mudança/)).toBeVisible();
  await page.getByRole("button", { name: "Publicar mesmo sem alterações" }).click();
  await expect(page.getByText(/Versão 2 publicada/)).toBeVisible();
});

test("a base mudou: avisa com as diferenças e só publica com 'Publicar mesmo assim'", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await editarLimite(page, c.ministerioId, "3");
  // Como a edição é única, a base só muda se a vigente andar por fora: aqui fingimos que a edição nasceu da versão 7
  await c.admin.from("versoes_regras").update({ base_numero: 7 }).eq("ministerio_id", c.ministerioId).is("numero", null);

  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/publicar`);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText("A base mudou")).toBeVisible();
  await expect(page.getByText(/Outra pessoa publicou a versão 1 depois que você começou a editar a partir da versão 7/)).toBeVisible();
  await expect(page.getByText("limite de participações por pessoa no mês: de 2 para 3").last()).toBeVisible();
  const { count } = await c.admin.from("versoes_regras").select("*", { count: "exact", head: true }).eq("ministerio_id", c.ministerioId).is("numero", null);
  expect(count, "nada foi publicado ainda").toBe(1);

  await page.getByRole("button", { name: "Publicar mesmo assim" }).click();
  await expect(page.getByText(/Versão 2 publicada/)).toBeVisible();
});

test("a geração registra a versão das regras e o resultado, as limitações e a conferência a mostram", async ({ page }) => {
  test.setTimeout(90_000);
  const c = await criarLouvorDeTeste(3);
  const [a, b, d] = c.pessoas;
  await c.admin.from("sexos_participantes").insert([
    { ministerio_id: c.ministerioId, perfil_id: a.id, sexo: "feminino" },
    { ministerio_id: c.ministerioId, perfil_id: b.id, sexo: "feminino" },
    { ministerio_id: c.ministerioId, perfil_id: d.id, sexo: "masculino" },
  ]);
  await darAptidoes(c.admin, a.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, b.id, [c.funcaoId("Vocal")]);
  await darAptidoes(c.admin, d.id, [c.funcaoId("Bateria")]);
  const domingos = domingosDoProximoMes().slice(0, 2);
  await criarConsultaDeTeste(c.admin, c.ministerioId, `Consulta ${c.sufixo}`, domingos, { [a.id]: "DD", [b.id]: "DD", [d.id]: "DD" });

  await entrarCom(page, "lider@teste.local");
  await editarLimite(page, c.ministerioId, "3");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/publicar`);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText(/Versão 2 publicada/)).toBeVisible();

  await page.goto(`/ministerios/${c.ministerioId}/louvor/gerar`);
  await page.getByRole("link", { name: new RegExp(`Consulta ${c.sufixo}`) }).click();
  await page.getByRole("button", { name: "Conferir antes de gerar" }).click();
  await page.getByRole("button", { name: "Gerar escalas" }).click();
  await expect(page.getByText("2 escalas criadas em rascunho.")).toBeVisible();
  await expect(page.getByText(/Regras: versão 2, de /).first()).toBeVisible();

  await page.goto(`/ministerios/${c.ministerioId}/louvor/limitacoes`);
  await expect(page.getByText(/Regras: versão 2, de /)).toBeVisible();
  const { data: geracao } = await c.admin.from("geracoes_escala").select("versoes_regras(numero)").eq("ministerio_id", c.ministerioId).single();
  expect((geracao as unknown as { versoes_regras: { numero: number } }).versoes_regras.numero).toBe(2);
});
