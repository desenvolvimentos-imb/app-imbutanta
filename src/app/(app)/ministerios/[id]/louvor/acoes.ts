"use server";
// Ações do Louvor: cadastros de apoio (sexo, grupos familiares, dependências, exceções de acúmulo).
// A regra de verdade está nas funções SQL (só o gestor, ministério ativo e com regras, pessoas
// ativas, grupo único por pessoa, dependência mútua); aqui validamos o formato e repassamos,
// traduzindo os erros.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { criarClienteServidor } from "@/lib/supabase/server";
import { lerEscala } from "@/lib/escalas/consultas";
import { quemPodeEntrar, type NaoPodeEntrar, type PodeEntrar } from "@/lib/louvor/candidatos";
import { ErroDadosLouvor, lerDadosLouvor, montarResultadoParaSalvar, publicarMesNoBanco, salvarGeracao, salvarRestricoesMes } from "@/lib/louvor/dados";
import type { EstadoMontagem } from "@/lib/louvor/estado";
import { ErroGeracao, gerar } from "@/lib/louvor/gerar";
import { dataIsoValida, primeiroDiaDoMes } from "@/lib/louvor/mes";
import { validarPedido } from "@/lib/louvor/pedido";
import { ErroRegra } from "@/lib/louvor/regras";
import type { Pedido, RestricaoMes } from "@/lib/louvor/tipos";
import {
  validarDependencia, validarExcecao, validarFormularioGeracao, validarGrupo, validarId, validarMinistros,
  validarRestricoes,
} from "@/lib/louvor/validacao";

function atualizar(ministerioId: string) {
  revalidatePath(`/ministerios/${ministerioId}/equipe`);
  revalidatePath(`/ministerios/${ministerioId}/ajustes`);
}

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "");

export async function salvarGrupo(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const grupoId = texto(formData, "grupo");
  const grupo = grupoId === "" ? { ok: true as const, valor: null } : validarId(grupoId);
  if (!grupo.ok) return { erro: "Grupo não encontrado." };
  const valores = { nome: texto(formData, "nome") };
  const dados = validarGrupo({ nome: valores.nome, integrantes: formData.getAll("integrantes").map(String) });
  if (!dados.ok) return { erro: dados.mensagem, valores };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_grupo_familiar", {
    p_ministerio: ministerio.valor, p_grupo: grupo.valor, p_nome: dados.valor.nome, p_integrantes: dados.valor.integrantes,
  });
  atualizar(ministerio.valor);
  if (error) return { erro: traduzirErro(error), valores };
  return { info: grupo.valor ? "Grupo salvo." : "Grupo criado." };
}

export async function removerGrupo(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const grupo = validarId(formData.get("grupo"));
  if (!ministerio.ok || !grupo.ok) return { erro: "Grupo não encontrado." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("remover_grupo_familiar", { p_grupo: grupo.valor });
  atualizar(ministerio.valor);
  if (error) return { erro: traduzirErro(error) };
  return { info: "Grupo removido." };
}

export async function salvarDependencia(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const dados = validarDependencia({ dependente: formData.get("dependente"), requerida: formData.get("requerida") });
  if (!dados.ok) return { erro: dados.mensagem };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_dependencia", {
    p_ministerio: ministerio.valor, p_dependente: dados.valor.dependente, p_requerida: dados.valor.requerida,
  });
  atualizar(ministerio.valor);
  if (error) return { erro: traduzirErro(error) };
  return { info: "Dependência cadastrada." };
}

export async function removerDependencia(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const dados = validarDependencia({ dependente: formData.get("dependente"), requerida: formData.get("requerida") });
  if (!ministerio.ok || !dados.ok) return { erro: "Dependência não encontrada." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("remover_dependencia", {
    p_ministerio: ministerio.valor, p_dependente: dados.valor.dependente, p_requerida: dados.valor.requerida,
  });
  atualizar(ministerio.valor);
  if (error) return { erro: traduzirErro(error) };
  return { info: "Dependência removida." };
}

export async function salvarExcecao(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const dados = validarExcecao({
    pessoa: formData.get("pessoa"), funcaoA: formData.get("funcao_a"), funcaoB: formData.get("funcao_b"),
  });
  if (!dados.ok) return { erro: dados.mensagem };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_excecao_acumulo", {
    p_ministerio: ministerio.valor, p_perfil: dados.valor.pessoa,
    p_funcao_a: dados.valor.funcaoA, p_funcao_b: dados.valor.funcaoB,
  });
  atualizar(ministerio.valor);
  if (error) return { erro: traduzirErro(error) };
  return { info: "Exceção de acúmulo cadastrada." };
}

export async function removerExcecao(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const excecao = validarId(formData.get("excecao"));
  if (!ministerio.ok || !excecao.ok) return { erro: "Exceção não encontrada." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("remover_excecao_acumulo", { p_excecao: excecao.valor });
  atualizar(ministerio.valor);
  if (error) return { erro: traduzirErro(error) };
  return { info: "Exceção removida." };
}

// ===== O mês (037) =====

export type CandidatosDaVaga = { erro?: string; podem?: PodeEntrar[]; naoPodem?: NaoPodeEntrar[] };

/** Quem pode entrar numa vaga, para a folha de troca. Só leitura; o banco só entrega o retrato a quem gere. */
export async function lerQuemPodeEntrar(ministerioId: string, escalaId: string, vagaId: string): Promise<CandidatosDaVaga> {
  const [ministerio, escala, vaga] = [validarId(ministerioId), validarId(escalaId), validarId(vagaId)];
  if (!ministerio.ok || !escala.ok || !vaga.ok) return { erro: "Vaga não encontrada." };
  try {
    const detalhe = await lerEscala(escala.valor);
    const retrato = detalhe ? await lerDadosLouvor(ministerio.valor, primeiroDiaDoMes(detalhe.escala.data)) : null;
    const atual = retrato?.dados.escalas.find((e) => e.id === escala.valor)?.vagas.find((v) => v.id === vaga.valor);
    if (!retrato || !atual) return { erro: "Vaga não encontrada." };
    return quemPodeEntrar(retrato.dados, { escalaId: escala.valor, vagaId: vaga.valor, funcaoId: atual.funcaoId, rotulo: atual.rotulo, pessoaId: atual.pessoaId });
  } catch (e) {
    if (e instanceof ErroRegra || e instanceof ErroDadosLouvor) return { erro: e.message };
    throw e;
  }
}

export async function publicarMes(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const mes = texto(formData, "mes");
  if (!ministerio.ok || !dataIsoValida(mes)) return { erro: "Mês não encontrado." };
  const { erro } = await publicarMesNoBanco(ministerio.valor, primeiroDiaDoMes(mes));
  revalidatePath(`/ministerios/${ministerio.valor}`);
  revalidatePath("/minhas-escalas");
  if (erro) return { erro: traduzirErro(erro) };
  redirect(`/ministerios/${ministerio.valor}?mes=${mes.slice(0, 7)}`);
}

/** Lê um campo escondido com JSON; ausente ou inválido vira lista vazia (a validação recusa o que não for lista). */
function lerJson(formData: FormData, campo: string): unknown {
  try {
    return JSON.parse(texto(formData, campo) || "[]");
  } catch {
    return null;
  }
}

/**
 * Monta as escalas do mês: confere o pedido, roda o motor (puro, em `src/lib/louvor`) e grava tudo ou nada. `rascunhos_vistos` diz quais datas a
 * tela já avisou que seriam refeitas; se surgiu rascunho em outra data, avisa e espera um novo toque.
 */
export async function montarMes(_anterior: EstadoMontagem, formData: FormData): Promise<EstadoMontagem> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };
  const form = validarFormularioGeracao({
    consulta: texto(formData, "consulta"), datas: formData.getAll("datas").map(String), evento: "", horario: texto(formData, "horario"),
  });
  if (!form.ok) return { erro: form.mensagem };
  const ministros = validarMinistros(lerJson(formData, "ministros"));
  if (!ministros.ok) return { erro: ministros.mensagem };
  const restricoes = validarRestricoes(lerJson(formData, "restricoes"));
  if (!restricoes.ok) return { erro: restricoes.mensagem };
  const vistos = texto(formData, "rascunhos_vistos").split(",").filter(Boolean);

  const mes = primeiroDiaDoMes(form.valor.datas[0]);
  try {
    const retrato = await lerDadosLouvor(ministerio.valor, mes);
    if (!retrato) return { erro: "Ministério não encontrado." };
    const pedido: Pedido = {
      consultaId: form.valor.consulta, datas: form.valor.datas, evento: form.valor.evento, horario: form.valor.horario,
      ministros: ministros.valor.map((m) => ({ pessoaId: m.pessoa, data: m.data })),
    };
    const restricoesDoMes: RestricaoMes[] = restricoes.valor.map((r) => r.tipo === "limite_participacoes"
      ? { tipo: r.tipo, pessoaId: r.pessoa, limitePreferido: r.limitePreferido, limiteMaximo: r.limiteMaximo }
      : r.tipo === "funcao_proibida"
        ? { tipo: r.tipo, pessoaId: r.pessoa, funcaoId: r.funcao }
        : { tipo: r.tipo, pessoaId: r.pessoa, funcaoId: r.funcao, datas: r.datas });
    const dados = { ...retrato.dados, restricoesMes: restricoesDoMes };

    const validacao = validarPedido(dados, pedido);
    if (validacao.erros.length > 0) return { erros: validacao.erros.map((e) => e.mensagem) };
    const comRascunho = dados.escalas.filter((e) => e.situacao === "rascunho" && pedido.datas.includes(e.data)).map((e) => e.data);
    if (comRascunho.some((d) => !vistos.includes(d))) return { rascunhos: [...new Set(comRascunho)].sort() };

    const gravado = await salvarRestricoesMes(ministerio.valor, mes, restricoesDoMes);
    if (gravado.erro) return { erro: traduzirErro(gravado.erro) };
    const resultado = gerar(dados, pedido);
    const salvo = await salvarGeracao(
      ministerio.valor, form.valor.consulta, montarResultadoParaSalvar(resultado, pedido, mes), retrato.versao, retrato.versaoRegras.id, comRascunho.length > 0);
    if (salvo.erro) return { erro: traduzirErro(salvo.erro) };
    if (!salvo.resposta?.salva) return { rascunhos: salvo.resposta?.datas_com_rascunho ?? comRascunho };
  } catch (e) {
    if (e instanceof ErroRegra || e instanceof ErroGeracao || e instanceof ErroDadosLouvor) return { erro: e.message };
    throw e;
  }
  revalidatePath(`/ministerios/${ministerio.valor}`);
  revalidatePath(`/ministerios/${ministerio.valor}/resultado`);
  redirect(`/ministerios/${ministerio.valor}?mes=${mes.slice(0, 7)}`);
}
