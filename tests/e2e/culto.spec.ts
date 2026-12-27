// Feature 031, o culto como centro: o líder cria a escala escolhendo o culto; o escalado vê o cartão e a página; quem não serve recebe o
// mesmo 404 de uma tela que não existe; o administrador escreve observações; o líder abre uma consulta pelos cultos de um período.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

const ID_LUCAS = "11111111-1111-1111-1111-111111111102"; // lider@teste.local (seed)

async function criarPessoa(prefixo: string, sufixo: string) {
  const admin = clienteAdmin();
  const nome = `${prefixo} ${sufixo}`;
  const email = emailNovo(prefixo.toLowerCase());
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome } });
  if (error) throw error;
  await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", data.user.id);
  return { id: data.user.id as string, nome, email };
}

test("do culto à escala: acesso, observações e consulta por culto", async ({ page }) => {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data: m, error } = await admin.from("ministerios").insert({ nome: `Equipe Culto ${sufixo}`, descricao: "", serve_no_culto: true }).select("id").single();
  if (error) throw error;
  const pessoa = await criarPessoa("Escalada", sufixo);
  const fora = await criarPessoa("Fora", sufixo);
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: m.id, perfil_id: ID_LUCAS, papel: "lider" },
    { ministerio_id: m.id, perfil_id: pessoa.id, papel: "participante" },
  ]);
  const { data: funcao } = await admin.from("funcoes_ministerio").insert({ ministerio_id: m.id, nome: "Vocal" }).select("id").single();
  await admin.from("aptidoes").insert({ funcao_id: funcao?.id, perfil_id: pessoa.id, tipo: "principal" });
  const titulo = `Culto de teste ${sufixo}`;
  const data = dataEmDias(3);
  const culto = await criarEventoDeTeste({ titulo, tipo: "culto", data, horaInicio: "19:30" });

  try {
    // ===== Líder: da aba Cultos do ministério (035), cria a escala com o culto já escolhido, põe a pessoa e publica =====
    await entrarCom(page, "lider@teste.local");
    await page.goto(`/ministerios/${m.id}?culto=${culto.ocorrenciaId}`);
    const naAba = page.getByTestId("culto-do-ministerio").filter({ hasText: titulo });
    await expect(naAba.getByTestId("item-escala")).toContainText("Falta criar");
    await naAba.getByRole("link", { name: /^Escala/ }).click();
    await expect(page.getByLabel("Culto", { exact: true })).toHaveValue(culto.ocorrenciaId);
    await expect(page.getByLabel("Horário de início")).toHaveCount(0);
    await page.getByRole("button", { name: "Criar escala" }).click();
    await expect(page.getByRole("heading", { name: titulo, level: 1 })).toBeVisible();
    await expect(page.getByText("19:30").first()).toBeVisible();

    const nova = page.getByRole("region", { name: "Adicionar vaga" });
    await nova.getByLabel("Função").selectOption({ label: "Vocal" });
    await nova.getByLabel("Pessoa").selectOption({ label: pessoa.nome });
    await nova.getByRole("button", { name: "Adicionar vaga" }).click();
    await expect(page.getByRole("heading", { name: "Vocal", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Publicar escala" }).click();
    await expect(page.getByText("Publicada").first()).toBeVisible();

    await page.goto(`/ministerios/${m.id}?culto=${culto.ocorrenciaId}`);
    await expect(naAba.getByTestId("item-escala")).toContainText("1 sem resposta");

    // ===== Quem está escalada: cartão no Início e página do culto, também pela agenda =====
    await sairDoApp(page);
    await entrarCom(page, pessoa.email);
    await page.goto("/inicio");
    const cartao = page.getByRole("region", { name: "Você serve no próximo culto" });
    await expect(cartao).toContainText("Vocal");
    await cartao.getByRole("link", { name: "Ver o culto" }).click();
    await expect(page.getByRole("heading", { name: titulo, level: 1 })).toBeVisible();
    await expect(page.getByTestId("equipe-do-culto").filter({ hasText: `Equipe Culto ${sufixo}` })).toContainText(`${pessoa.nome} (você)`);
    await page.goto(`/agenda/${culto.ocorrenciaId}`);
    await expect(page).toHaveURL(new RegExp(`/cultos/${culto.ocorrenciaId}`));

    // ===== Quem não serve: a agenda mostra o evento; a página do culto não existe =====
    await sairDoApp(page);
    await entrarCom(page, fora.email);
    await page.goto(`/agenda/${culto.ocorrenciaId}`);
    await expect(page.getByRole("heading", { name: titulo, level: 1 })).toBeVisible();
    await expect(page.getByText(pessoa.nome)).toHaveCount(0);
    const resposta = await page.goto(`/cultos/${culto.ocorrenciaId}`);
    expect(resposta?.status()).toBe(404);
    expect((await page.goto("/cultos"))?.status()).toBe(404);

    // ===== Administrador: observações, organização e configuração =====
    await sairDoApp(page);
    await entrarCom(page, "admin@teste.local");
    await page.goto(`/cultos/${culto.ocorrenciaId}`);
    await page.getByLabel("Escrever observações").fill("Chegar 30 minutos antes.");
    await page.getByRole("button", { name: "Salvar observações" }).click();
    await expect(page.getByTestId("observacoes-do-culto")).toHaveText("Chegar 30 minutos antes.");
    await page.goto("/cultos");
    await expect(page.getByTestId("culto-pendencias").filter({ hasText: titulo })).toContainText("1 resposta pendente");
    await page.goto(`/ministerios/${m.id}/ajustes`);
    await expect(page.getByRole("checkbox", { name: "Serve nos cultos" })).toBeChecked();

    // ===== Líder: consulta de disponibilidade pelos cultos do período =====
    await sairDoApp(page);
    await entrarCom(page, "lider@teste.local");
    await page.goto(`/ministerios/${m.id}/disponibilidade/nova`);
    await page.getByLabel("Título").fill("Cultos da semana");
    await page.getByLabel("Até", { exact: true }).fill(data);
    await page.getByRole("button", { name: "Adicionar os cultos do período" }).click();
    await expect(page.getByText(`19:30 · ${titulo}`)).toBeVisible();
    await page.getByRole("button", { name: "Criar consulta" }).click();
    await expect(page.getByRole("heading", { name: "Cultos da semana", level: 1 })).toBeVisible();
    await expect(page.getByText(titulo).first()).toBeVisible();
  } finally {
    // Nada fica para os outros testes: a consulta aberta somaria uma pendência à conta do líder do seed (o contador da navegação cresce).
    await admin.from("consultas_disponibilidade").delete().eq("ministerio_id", m.id);
    await culto.limpar();
    await admin.from("ministerios").update({ serve_no_culto: false, ativo: false }).eq("id", m.id);
  }
});
