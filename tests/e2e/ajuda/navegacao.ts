// Ajudas para os testes da navegação (funcionalidade 012).
import { expect, type Locator, type Page } from "@playwright/test";

/** Nenhuma tela pode exigir rolagem horizontal da página, em largura nenhuma. */
export async function semRolagemHorizontal(page: Page, descricao: string) {
  const cabe = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(cabe, `Rolagem horizontal em ${descricao}`).toBe(true);
}

/** A navegação principal (a única com este nome acessível). */
export const navegacaoPrincipal = (page: Page): Locator => page.getByRole("navigation", { name: "Principal" });

/** O botão do menu da pessoa (nome acessível "Menu da pessoa", mesmo mostrando só as iniciais). */
export const botaoDoMenu = (page: Page): Locator => page.getByRole("button", { name: /^Menu da pessoa/ });

export async function abrirMenuDaPessoa(page: Page) {
  await botaoDoMenu(page).click();
  await expect(botaoDoMenu(page)).toHaveAttribute("aria-expanded", "true");
}

/** Abre o menu da pessoa (se ainda estiver fechado) e devolve o link com o nome pedido, dentro dele. */
export async function linkDoMenu(page: Page, nome: string | RegExp): Promise<Locator> {
  if ((await botaoDoMenu(page).getAttribute("aria-expanded")) !== "true") await abrirMenuDaPessoa(page);
  return page.getByRole("link", { name: nome });
}

/**
 * Executa os passos de uma tarefa de referência, contando cada clique de navegação ou de conclusão (preencher campos não
 * conta; ver Premissas da spec). Começa em /inicio; cada passo recebe a página e faz UM clique.
 */
export async function contarCliques(page: Page, passos: Array<(p: Page) => Promise<void>>): Promise<number> {
  await page.goto("/inicio");
  for (const passo of passos) await passo(page);
  return passos.length;
}

// ---- Dados de apoio (fictícios): uma pessoa com escala publicada ainda sem resposta ----
import { clienteAdmin } from "./admin";
import { emailNovo, SENHA } from "./email";
import { DADOS_META } from "./dados-pessoais";

const ID_LUCAS = "11111111-1111-1111-1111-111111111102"; // lider@teste.local (seed)

function diaEm(dias: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() + dias * 86_400_000));
}

/** Cria um ministério fictício e uma pessoa escalada numa escala publicada, sem resposta: gera pendência "Escalas". */
export async function criarPessoaComEscalaSemResposta(prefixo = "Nav") {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = emailNovo(prefixo.toLowerCase());
  const nome = `${prefixo} Escalada ${sufixo}`;
  const { data: usuario, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome } });
  if (error) throw error;
  await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", usuario.user.id);
  const { data: m } = await admin.from("ministerios").insert({ nome: `Teste Nav ${sufixo}`, descricao: "" }).select("id").single();
  if (!m) throw new Error("ministério não criado");
  await admin.from("participacoes_ministerio").insert([
    { ministerio_id: m.id, perfil_id: ID_LUCAS, papel: "lider" },
    { ministerio_id: m.id, perfil_id: usuario.user.id, papel: "participante" },
  ]);
  const { data: f } = await admin.from("funcoes_ministerio").insert({ ministerio_id: m.id, nome: "Vocal" }).select("id").single();
  const { data: e } = await admin.from("escalas").insert({ ministerio_id: m.id, evento: `Culto Nav ${sufixo}`, data: diaEm(3), horario: "19:00", situacao: "publicada" }).select("id").single();
  await admin.from("vagas_escala").insert({ escala_id: e?.id, funcao_id: f?.id, perfil_id: usuario.user.id });
  return { id: usuario.user.id as string, email, nome, ministerioId: m.id as string };
}

/** Pessoa aprovada, sem escala, troca nem consulta: o painel dela fica sem pendências. */
export async function criarPessoaSemPendencias(prefixo = "Livre") {
  const admin = clienteAdmin();
  const nome = `${prefixo} ${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = emailNovo(prefixo.toLowerCase());
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome } });
  if (error) throw error;
  await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", data.user.id);
  return { id: data.user.id as string, email, nome };
}

/**
 * Conta nova pendente COM pedido de entrada no Louvor: o administrador vê "pedido para decidir" e "conta para aprovar".
 * Cada teste cria a sua; não depende do que outros arquivos deixaram no banco (feature 018: fragmentos não dividem banco).
 */
export async function criarPedidoDeEntradaPendente(prefixo = "Pedido") {
  const admin = clienteAdmin();
  const nome = `${prefixo} ${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const email = emailNovo(prefixo.toLowerCase());
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { ...DADOS_META, nome } });
  if (error) throw error;
  const LOUVOR = "22222222-2222-2222-2222-222222222201";
  const r = await admin.from("pedidos_entrada_ministerio").insert({ ministerio_id: LOUVOR, perfil_id: data.user.id });
  if (r.error) throw r.error;
  return { id: data.user.id as string, email, nome };
}
