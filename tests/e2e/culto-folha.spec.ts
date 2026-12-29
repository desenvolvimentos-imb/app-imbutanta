// Features 032 a 034, a folha do culto: o administrador monta a ordem e a pregação e avisa a equipe; o ministro escalado escolhe as músicas;
// quem prega passa a ver a folha sem estar em escala; quem não serve continua sem ver; a versão para imprimir segue o mesmo acesso.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { emailNovo, SENHA } from "./ajuda/email";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

async function criarPessoa(prefixo: string, sufixo: string) {
  const admin = clienteAdmin();
  const nome = `${prefixo} ${sufixo}`;
  const email = emailNovo(prefixo.toLowerCase());
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome } });
  if (error) throw error;
  await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", data.user.id);
  return { id: data.user.id as string, nome, email };
}

test("folha do culto: ordem, pregação, músicas, aviso e impressão", async ({ page }) => {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data: louvor, error } = await admin.from("ministerios").select("id").eq("nome", "Louvor").single();
  if (error) throw error;
  const ministro = await criarPessoa("Ministro", sufixo);
  const prega = await criarPessoa("Prega", sufixo);
  const fora = await criarPessoa("Fora", sufixo);
  await admin.from("participacoes_ministerio").insert({ ministerio_id: louvor.id, perfil_id: ministro.id, papel: "participante" });
  const { data: funcao, error: erroFuncao } = await admin.from("funcoes_ministerio").insert({ ministerio_id: louvor.id, nome: `Ministro ${sufixo}` }).select("id").single();
  if (erroFuncao) throw erroFuncao;
  const titulo = `Culto da folha ${sufixo}`;
  const musica = `Canção ${sufixo}`;
  const data = dataEmDias(4);
  const culto = await criarEventoDeTeste({ titulo, tipo: "culto", data, horaInicio: "19:00" });
  const { data: escala, error: erroEscala } = await admin
    .from("escalas").insert({ ministerio_id: louvor.id, evento: titulo, data, horario: "19:00", ocorrencia_id: culto.ocorrenciaId, situacao: "publicada" }).select("id").single();
  if (erroEscala) throw erroEscala;
  const { error: erroVaga } = await admin.from("vagas_escala").insert({ escala_id: escala.id, funcao_id: funcao.id, perfil_id: ministro.id });
  if (erroVaga) throw erroVaga;

  try {
    // ===== Antes de tudo: quem vai pregar ainda não vê o culto =====
    await entrarCom(page, prega.email);
    expect((await page.goto(`/cultos/${culto.ocorrenciaId}`))?.status()).toBe(404);

    // ===== Administrador: biblioteca, ordem a partir do modelo e pregação =====
    await sairDoApp(page);
    await entrarCom(page, "admin@teste.local");
    await page.goto("/musicas/nova");
    await page.getByLabel("Título").fill(musica);
    await page.getByLabel("Tom (opcional)").selectOption("G");
    await page.getByRole("button", { name: "Salvar música" }).click();
    await expect(page.getByText("entrou na biblioteca")).toBeVisible();

    await page.goto(`/cultos/${culto.ocorrenciaId}/montar`);
    await page.getByLabel("Quem prega", { exact: true }).selectOption(prega.id);
    await page.getByLabel("Tema (opcional)").fill("A graça que basta");
    await page.getByLabel("Começar de um modelo ou de um culto anterior").selectOption({ label: "Culto de domingo" });
    await page.getByRole("button", { name: "Usar esta ordem" }).click();
    const momentos = page.getByTestId("momento-editavel");
    await expect(momentos).toHaveCount(5);
    await momentos.first().getByLabel("Minutos").fill("25");
    await page.getByRole("button", { name: "Subir: Avisos" }).click();
    await expect(momentos.nth(3).getByLabel("Nome", { exact: true })).toHaveValue("Avisos");
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByRole("heading", { name: titulo, level: 1 })).toBeVisible();
    await expect(page.getByTestId("ordem-do-culto").getByRole("listitem")).toHaveCount(5);
    await expect(page.getByText("A graça que basta")).toBeVisible();

    // ===== Avisar a equipe: uma vez por novidade =====
    await page.getByRole("button", { name: "Avisar a equipe" }).click();
    await expect(page.getByText("2 pessoas foram notificadas.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Avisar a equipe" })).toHaveCount(0);

    // ===== Ministro escalado: escolhe as músicas, mas não monta a ordem =====
    await sairDoApp(page);
    await entrarCom(page, ministro.email);
    expect((await page.goto(`/cultos/${culto.ocorrenciaId}/montar`))?.status()).toBe(404);
    // Do lembrete do Início à aba Cultos do Louvor (035); ao salvar, volta para lá.
    await page.goto("/inicio");
    await page.getByRole("link", { name: /Escolher as músicas do culto de/ }).click();
    // 037: no Louvor a aba é o mês; o culto de onde se vem já está aberto, com quem serve e as músicas.
    const naAba = page.getByTestId("cultos-do-mes").locator("details").filter({ hasText: ministro.nome });
    await expect(naAba.getByRole("link", { name: /^Músicas de .*: Escolher$/ })).toBeVisible();
    await naAba.getByRole("link", { name: /^Músicas/ }).click();
    await page.getByLabel("Buscar por título ou autor").fill(musica);
    await page.getByRole("button", { name: `Adicionar: ${musica}` }).click();
    await page.getByTestId("musica-do-culto").getByLabel("Tom").selectOption("A");
    await page.getByTestId("musica-do-culto").getByLabel("Momento").selectOption({ label: "Adoração" });
    await page.getByRole("button", { name: "Salvar músicas" }).click();
    await expect(naAba.getByRole("link", { name: /^Músicas de .*: 1 escolhida$/ })).toBeVisible();
    await naAba.getByRole("link", { name: "Ver a folha do culto" }).click();
    await expect(page.getByTestId("musicas-do-culto")).toContainText(musica);
    await expect(page.getByTestId("ordem-do-culto")).toContainText(`${musica} (A)`);

    // ===== Quem prega: vê a folha, foi notificado, não escolhe músicas; a impressão traz tudo =====
    await sairDoApp(page);
    await entrarCom(page, prega.email);
    await page.goto("/notificacoes");
    await expect(page.getByText("A folha do culto está pronta").first()).toBeVisible();
    await page.goto(`/cultos/${culto.ocorrenciaId}`);
    await expect(page.getByTestId("musicas-do-culto")).toContainText(musica);
    await expect(page.getByRole("link", { name: "Editar músicas" })).toHaveCount(0);
    await page.goto(`/cultos/${culto.ocorrenciaId}/imprimir`);
    await expect(page.getByRole("table", { name: "Ordem do culto" })).toContainText("Adoração");
    await expect(page.getByText(`${ministro.nome} · Ministro ${sufixo}`)).toBeVisible();

    // ===== Quem não serve: nem a folha, nem a impressão, nem a biblioteca =====
    await sairDoApp(page);
    await entrarCom(page, fora.email);
    for (const rota of [`/cultos/${culto.ocorrenciaId}`, `/cultos/${culto.ocorrenciaId}/imprimir`, `/cultos/${culto.ocorrenciaId}/musicas`, "/musicas", "/cultos/modelos"])
      expect((await page.goto(rota))?.status(), rota).toBe(404);
  } finally {
    await admin.from("escalas").delete().eq("id", escala.id);
    await culto.limpar();
    await admin.from("musicas").delete().eq("titulo", musica);
    await admin.from("funcoes_ministerio").delete().eq("id", funcao.id);
    for (const p of [ministro, prega, fora]) await admin.auth.admin.deleteUser(p.id);
  }
});
