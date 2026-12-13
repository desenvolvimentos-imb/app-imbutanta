// 027 (histórias 1 e 2): o ministério tem três abas (Escalas, Equipe, Ajustes); a aba Escalas mostra a faixa de atenção só quando há
// pendência e tem UM botão "Nova escala". Só pessoas e ministérios fictícios.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { emailNovo, SENHA } from "./ajuda/email";
import { DADOS_META } from "./ajuda/dados-pessoais";
import { criarPessoa, ID_LUCAS } from "./ajuda/disponibilidade";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { entrarCom } from "./ajuda/login";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed)

async function criarMinisterioSemGeracao() {
  const admin = clienteAdmin();
  const { data, error } = await admin.from("ministerios").insert({ nome: `Teste Abas ${Date.now()}${Math.floor(Math.random() * 100)}`, descricao: "" }).select("id").single();
  if (error) throw error;
  await admin.from("participacoes_ministerio").insert({ ministerio_id: data.id, perfil_id: ID_LUCAS, papel: "lider" });
  return { id: data.id as string, admin };
}

test("líder vê as três abas e um único Nova escala com as duas formas (ministério com geração)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);

  const abas = page.getByRole("navigation", { name: "Seções do ministério" });
  await expect(abas.getByRole("link", { name: "Escalas" })).toHaveAttribute("aria-current", "page");
  await expect(abas.getByRole("link", { name: "Equipe" })).toBeVisible();
  await expect(abas.getByRole("link", { name: "Ajustes" })).toBeVisible();

  // Um só botão, que oferece as duas formas
  await expect(page.getByRole("button", { name: "Nova escala" })).toHaveCount(1);
  await page.getByRole("button", { name: "Nova escala" }).click();
  const folha = page.getByRole("dialog", { name: "Nova escala" });
  await expect(folha.getByRole("link", { name: /Montar à mão/ })).toBeVisible();
  await expect(folha.getByRole("link", { name: /Gerar a partir da disponibilidade/ })).toBeVisible();

  // Nenhum dos nomes antigos
  await page.keyboard.press("Escape");
  await expect(page.getByText(/escalas automáticas/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Cadastros de apoio|Funções e aptidões|Louvor:/ })).toHaveCount(0);
});

test("ministério sem geração: Nova escala vai direto à montagem à mão", async ({ page }) => {
  const m = await criarMinisterioSemGeracao();
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${m.id}`);
  const nova = page.getByRole("link", { name: "Nova escala" });
  await expect(nova).toHaveAttribute("href", `/ministerios/${m.id}/escalas/nova`);
  await expect(page.getByRole("link", { name: "Resultado do mês" })).toHaveCount(0);
});

test("a faixa de atenção mostra o pedido de entrada pendente e some sem pendência", async ({ page }) => {
  const m = await criarMinisterioSemGeracao();
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${m.id}`);
  await expect(page.getByRole("region", { name: "O que precisa de atenção" })).toHaveCount(0);

  const sufixo = `${Date.now()}`;
  const pessoa = await criarPessoa("Pedinte", sufixo);
  const { error } = await m.admin.from("pedidos_entrada_ministerio").insert({ ministerio_id: m.id, perfil_id: pessoa.id });
  if (error) throw error;
  await page.reload();
  const faixa = page.getByRole("region", { name: "O que precisa de atenção" });
  await expect(faixa.getByRole("link", { name: "1 pedido de entrada" })).toBeVisible();
  await faixa.getByRole("link", { name: "1 pedido de entrada" }).click();
  await expect(page).toHaveURL(new RegExp(`/ministerios/${m.id}/equipe`));
  await expect(page.getByText(`${pessoa.nome}`)).toBeVisible();
});

test("participante comum vê só Escalas e Equipe; quem não participa vê só Participar", async ({ page }) => {
  const m = await criarMinisterioSemGeracao();
  await m.admin.from("participacoes_ministerio").insert({ ministerio_id: m.id, perfil_id: ID_MARTA, papel: "participante" });
  await entrarCom(page, "membro@teste.local");
  await page.goto(`/ministerios/${m.id}`);
  const abas = page.getByRole("navigation", { name: "Seções do ministério" });
  await expect(abas.getByRole("link", { name: "Equipe" })).toBeVisible();
  await expect(abas.getByRole("link", { name: "Ajustes" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Nova escala" })).toHaveCount(0);
  expect((await page.goto(`/ministerios/${m.id}/ajustes`))?.status()).toBe(404);

  // Quem não participa: só o convite
  const sufixo = `${Date.now()}`;
  const fora = await criarPessoa("Forasteira", sufixo);
  await m.admin.from("perfis").update({ situacao: "aprovado" }).eq("id", fora.id);
  await page.context().clearCookies();
  await entrarCom(page, fora.email);
  await page.goto(`/ministerios/${m.id}`);
  await expect(page.getByRole("heading", { name: "Participar deste ministério" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Seções do ministério" })).toHaveCount(0);
  expect((await page.goto(`/ministerios/${m.id}/equipe`))?.status()).toBe(404);
  void emailNovo; void SENHA; void DADOS_META;
});
