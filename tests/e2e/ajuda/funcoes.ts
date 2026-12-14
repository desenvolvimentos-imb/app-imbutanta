// Ajuda para os testes de "Gerenciar funções" (028, história 5): o nome da função aparece uma vez, como título, com um lápis ao lado.
// O mesmo percurso roda no celular e no computador (`funcoes-aptidoes.spec.ts` e `funcoes-aptidoes.computador.spec.ts`).
import { expect, type Locator, type Page } from "@playwright/test";
import { clienteAdmin } from "./admin";
import { entrarCom } from "./login";

const ID_LUCAS = "11111111-1111-1111-1111-111111111102"; // lider@teste.local (seed)

/** Ministério novo, liderado por Lucas, só com as funções pedidas (sem participantes além dele). */
export async function criarMinisterioComFuncoes(nomes: string[]) {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data: ministerio, error } = await admin.from("ministerios").insert({ nome: `Teste Edicao de Funcoes ${sufixo}`, descricao: "" }).select("id").single();
  if (error || !ministerio) throw error ?? new Error("ministério não criado");
  await admin.from("participacoes_ministerio").insert({ ministerio_id: ministerio.id, perfil_id: ID_LUCAS, papel: "lider" });
  const { error: erroFuncoes } = await admin.from("funcoes_ministerio").insert(nomes.map((nome) => ({ ministerio_id: ministerio.id, nome })));
  if (erroFuncoes) throw erroFuncoes;
  return { id: ministerio.id as string };
}

/** O cartão da função: o item da lista que tem o nome dela como título (o lápis some enquanto a edição está aberta, então não serve de chave). */
const cartaoDe = (page: Page, nome: string): Locator =>
  page.getByRole("listitem").filter({ has: page.getByText(nome, { exact: true }) }).filter({ has: page.getByRole("button", { name: /^(Desativar|Reativar) a função/ }) });

/** Abre "Gerenciar funções" na Equipe do ministério (a lista fica recolhida por padrão). */
async function abrirGestaoDeFuncoes(page: Page, ministerioId: string) {
  await page.goto(`/ministerios/${ministerioId}/equipe`);
  await page.getByText(/Gerenciar funções/).click();
}

/**
 * O percurso completo: nome único; lápis → foco no campo → salvar fecha e mostra o novo título; nome repetido mantém a edição aberta
 * com a mensagem; Cancelar fecha sem salvar; Desativar e Reativar seguem como antes.
 */
export async function percursoDeRenomearFuncoes(page: Page) {
  const m = await criarMinisterioComFuncoes(["Vocal", "Violão"]);
  await entrarCom(page, "lider@teste.local");
  await abrirGestaoDeFuncoes(page, m.id);

  // O nome aparece uma única vez, como título; o campo de edição só existe depois do lápis.
  const vocal = cartaoDe(page, "Vocal");
  await expect(vocal.getByText("Vocal", { exact: true })).toHaveCount(1);
  await expect(vocal.getByLabel("Novo nome")).toHaveCount(0);

  // Lápis: abre o campo já com o foco e com o nome atual; o lápis some enquanto edita.
  await vocal.getByRole("button", { name: "Renomear a função Vocal", exact: true }).click();
  const campo = vocal.getByLabel("Novo nome");
  await expect(campo).toBeFocused();
  await expect(campo).toHaveValue("Vocal");
  await expect(vocal.getByRole("button", { name: "Renomear a função Vocal", exact: true })).toHaveCount(0);

  // Salvar: fecha a edição e o novo nome vira o título (ainda uma só vez).
  await campo.fill("Vocal Principal");
  await vocal.getByRole("button", { name: /^Salvar nome/ }).click();
  const renomeada = cartaoDe(page, "Vocal Principal");
  await expect(renomeada.getByText("Vocal Principal", { exact: true })).toHaveCount(1);
  await expect(renomeada.getByLabel("Novo nome")).toHaveCount(0);
  await expect(renomeada.getByRole("button", { name: "Renomear a função Vocal Principal", exact: true })).toBeVisible();

  // Nome repetido (caixa diferente): a edição continua aberta e mostra a mensagem; o título não muda.
  const violao = cartaoDe(page, "Violão");
  await violao.getByRole("button", { name: "Renomear a função Violão", exact: true }).click();
  const campoViolao = violao.getByLabel("Novo nome");
  await expect(campoViolao).toBeFocused();
  await campoViolao.fill("vocal principal");
  await violao.getByRole("button", { name: /^Salvar nome/ }).click();
  await expect(violao.getByRole("alert")).toContainText(/Já existe uma função/);
  await expect(campoViolao).toBeVisible();
  await expect(violao.getByText("Violão", { exact: true })).toHaveCount(1);

  // Cancelar: fecha sem salvar, o lápis volta e o título continua o mesmo.
  await campoViolao.fill("Outro nome qualquer");
  await violao.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(violao.getByLabel("Novo nome")).toHaveCount(0);
  await expect(violao.getByText("Violão", { exact: true })).toHaveCount(1);
  await expect(violao.getByRole("button", { name: "Renomear a função Violão", exact: true })).toBeVisible();

  // Desativar e Reativar seguem: a função desativada não tem lápis; reativada, volta a ter.
  await violao.getByRole("button", { name: "Desativar a função Violão" }).click();
  await page.getByRole("button", { name: "Confirmar desativação: Violão" }).click();
  await expect(page.getByRole("button", { name: "Reativar a função Violão" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Renomear a função Violão", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reativar a função Violão" }).click();
  await expect(page.getByRole("button", { name: "Renomear a função Violão", exact: true })).toBeVisible();
}
