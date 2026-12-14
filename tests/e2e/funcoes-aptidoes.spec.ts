// T019 (História 1 da 003), reorganizado na 027: o líder cria funções do ministério e define aptidões pela Equipe; quem não é gestor
// não vê a gestão.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom } from "./ajuda/login";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { percursoDeRenomearFuncoes } from "./ajuda/funcoes";
import { acoesDe, linhaDe } from "./ajuda/listas";

const ID_LUCAS = "11111111-1111-1111-1111-111111111102"; // lider@teste.local (seed)

// Ministério novo, só para este teste, liderado por Lucas, com um participante aprovado.
async function criarMinisterioComParticipante() {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data: ministerio, error } = await admin
    .from("ministerios").insert({ nome: `Teste Funcoes ${sufixo}`, descricao: "" }).select("id").single();
  if (error) throw error;
  await admin.from("participacoes_ministerio").insert({ ministerio_id: ministerio.id, perfil_id: ID_LUCAS, papel: "lider" });

  const nome = `Participante Apto ${sufixo}`;
  const email = emailNovo("apto");
  const { data: pessoa, error: erroPessoa } = await admin.auth.admin.createUser({
    email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome },
  });
  if (erroPessoa) throw erroPessoa;
  await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", pessoa.user.id);
  await admin.from("participacoes_ministerio").insert({ ministerio_id: ministerio.id, perfil_id: pessoa.user.id, papel: "participante" });
  return { id: ministerio.id as string, nomeParticipante: nome, emailParticipante: email };
}

test("líder cria funções, recusa nome repetido, define aptidões e desativa uma função", async ({ page }) => {
  const m = await criarMinisterioComParticipante();
  await entrarCom(page, "lider@teste.local");

  // Da página do ministério até a Equipe (aba) e "Gerenciar funções" (ali mesmo)
  await page.goto(`/ministerios/${m.id}`);
  await page.getByRole("navigation", { name: "Seções do ministério" }).getByRole("link", { name: "Equipe" }).click();
  await expect(page.getByRole("heading", { name: "Equipe" })).toBeVisible();
  await page.getByText(/Gerenciar funções/).click();

  // Cria "Vocal" e "Violão"
  await page.getByLabel("Nova função").fill("Vocal");
  await page.getByRole("button", { name: "Criar função" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Vocal" }).first()).toBeVisible();
  await page.getByLabel("Nova função").fill("Violão");
  await page.getByRole("button", { name: "Criar função" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Violão" }).first()).toBeVisible();

  // Nome repetido (caixa diferente): erro claro
  await page.getByLabel("Nova função").fill("vocal");
  await page.getByRole("button", { name: "Criar função" }).click();
  await expect(page.locator("p[role=alert]").first()).toContainText("Já existe uma função ativa com esse nome neste ministério.");

  // Aptidões do participante pelo painel: Vocal principal e Violão secundária
  const painel = await acoesDe(page, m.nomeParticipante);
  await painel.getByLabel("Vocal", { exact: true }).selectOption("principal");
  await painel.getByLabel("Violão", { exact: true }).selectOption("secundaria");
  await painel.getByRole("button", { name: `Salvar aptidões de ${m.nomeParticipante}` }).click();
  await expect(linhaDe(page, m.nomeParticipante)).toContainText("Vocal");
  await page.reload();
  const painel2 = await acoesDe(page, m.nomeParticipante);
  await expect(painel2.getByLabel("Vocal", { exact: true })).toHaveValue("principal");
  await expect(painel2.getByLabel("Violão", { exact: true })).toHaveValue("secundaria");
  await page.keyboard.press("Escape");

  // Desativa "Violão" (duas etapas) e ela aparece como desativada, sem poder ser reescolhida
  await page.getByText(/Gerenciar funções/).click();
  await page.getByRole("button", { name: "Desativar a função Violão" }).click();
  await page.getByRole("button", { name: "Confirmar desativação: Violão" }).click();
  await expect(page.getByRole("button", { name: "Reativar a função Violão" })).toBeVisible();
});

// 028: o nome da função aparece uma só vez, como título, com um lápis ao lado (celular; o computador está em funcoes-aptidoes.computador.spec.ts).
test("renomear função pelo lápis: nome único, foco, salvar, nome repetido, cancelar, desativar e reativar", async ({ page }) => {
  await percursoDeRenomearFuncoes(page);
});

test("membro comum não vê a gestão de funções nem o painel", async ({ page }) => {
  const m = await criarMinisterioComParticipante();
  await entrarCom(page, m.emailParticipante);

  await page.goto(`/ministerios/${m.id}/equipe`);
  await expect(page.getByText(/Gerenciar funções/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Ações de/ })).toHaveCount(0);

  // O endereço antigo continua existindo e leva à Equipe (só leitura)
  const resposta = await page.goto(`/ministerios/${m.id}/funcoes`);
  expect(resposta?.status()).toBe(200);
  await expect(page.getByText(/Gerenciar funções/)).toHaveCount(0);
});
