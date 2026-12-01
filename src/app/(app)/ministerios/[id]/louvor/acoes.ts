"use server";
// Ações do Louvor: cadastros de apoio (sexo, grupos familiares, dependências, exceções de acúmulo).
// A regra de verdade está nas funções SQL (só o gestor, ministério ativo e com regras, pessoas
// ativas, grupo único por pessoa, dependência mútua); aqui validamos o formato e repassamos,
// traduzindo os erros.
import { revalidatePath } from "next/cache";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ErroDadosLouvor, lerDadosLouvor, montarResultadoParaSalvar, salvarGeracao, salvarRestricoesMes } from "@/lib/louvor/dados";
import type { EstadoGeracao, ResultadoParaTela } from "@/lib/louvor/estado";
import { ErroGeracao, gerar } from "@/lib/louvor/gerar";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import { textoDaFlexibilizacao } from "@/lib/louvor/textos";
import { validarPedido } from "@/lib/louvor/pedido";
import { ErroRegra } from "@/lib/louvor/regras";
import type { Pedido, RestricaoMes } from "@/lib/louvor/tipos";
import {
  validarDependencia, validarExcecao, validarFormularioGeracao, validarGrupo, validarId, validarMinistros,
  validarRestricoes, validarSexo,
} from "@/lib/louvor/validacao";

function atualizar(ministerioId: string) {
  revalidatePath(`/ministerios/${ministerioId}/louvor`);
  revalidatePath(`/ministerios/${ministerioId}/louvor/cadastros`);
}

const texto = (formData: FormData, campo: string) => String(formData.get(campo) ?? "");

/**
 * Salva o sexo de todos os participantes de uma vez. Só chama o banco para quem mudou (o formulário
 * manda o valor original junto), então salvar sem mexer em nada não faz nada.
 */
export async function salvarSexos(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  if (!ministerio.ok) return { erro: "Ministério não encontrado." };

  const supabase = await criarClienteServidor();
  let alterados = 0;
  for (const pessoaBruta of formData.getAll("pessoas").map(String)) {
    const pessoa = validarId(pessoaBruta);
    if (!pessoa.ok) return { erro: "Pessoa não encontrada." };
    const novo = validarSexo(texto(formData, `sexo-${pessoa.valor}`));
    if (!novo.ok) return { erro: novo.mensagem };
    if (texto(formData, `original-${pessoa.valor}`) === (novo.valor ?? "")) continue;
    const { error } = await supabase.rpc("definir_sexo", {
      p_ministerio: ministerio.valor, p_perfil: pessoa.valor, p_sexo: novo.valor,
    });
    if (error) {
      atualizar(ministerio.valor);
      return { erro: traduzirErro(error) };
    }
    alterados++;
  }
  atualizar(ministerio.valor);
  return { info: alterados === 0 ? "Nada mudou." : alterados === 1 ? "Salvo: 1 alteração." : `Salvas: ${alterados} alterações.` };
}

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

// ===== Gerar escalas =====

/** Lê um campo escondido com JSON; ausente = `undefined` (não mexer), inválido = `null`. */
function lerJson(formData: FormData, campo: string): unknown | null | undefined {
  const bruto = formData.get(campo);
  if (bruto === null) return undefined;
  try {
    return JSON.parse(String(bruto) || "[]");
  } catch {
    return null;
  }
}

function datasDoAviso(avisos: { codigo: string; detalhes?: Record<string, unknown> }[], codigo: string): string[] {
  const datas = avisos.find((a) => a.codigo === codigo)?.detalhes?.datas;
  return Array.isArray(datas) ? (datas as string[]) : [];
}

/**
 * Gera as escalas em dois tempos, pelo mesmo formulário:
 *  - etapa "conferir": roda só a validação do pedido e devolve erros e avisos (nada é gravado);
 *  - etapa "gerar": lê o retrato do mês, roda o motor e aplica o resultado de forma atômica. Se
 *    houver rascunho nas datas, só segue com a confirmação do líder (`confirmar_substituicao`).
 * O motor é puro (src/lib/louvor); o banco confere acesso, versão do retrato e tudo-ou-nada.
 */
export async function gerarEscalas(_anterior: EstadoGeracao, formData: FormData): Promise<EstadoGeracao> {
  const etapa = texto(formData, "etapa") === "gerar" ? "gerar" : "conferir";
  const ministerio = validarId(formData.get("ministerio"));
  const datasBrutas = formData.getAll("datas").map(String);
  const valoresBrutos = {
    consulta: texto(formData, "consulta"), datas: datasBrutas,
    evento: texto(formData, "evento"), horario: texto(formData, "horario"),
  };
  if (!ministerio.ok) return { erro: "Ministério não encontrado.", valores: valoresBrutos };
  const form = validarFormularioGeracao(valoresBrutos);
  if (!form.ok) return { erro: form.mensagem, valores: valoresBrutos };
  const ministrosJson = texto(formData, "ministros");
  const restricoesJson = texto(formData, "restricoes");
  const valores = { ...form.valor, ministros: ministrosJson, restricoes: restricoesJson };
  const confirmou = texto(formData, "confirmar_substituicao") === "1";

  const ministrosLidos = validarMinistros(lerJson(formData, "ministros") ?? []);
  if (!ministrosLidos.ok) return { erro: ministrosLidos.mensagem, valores };
  const restricoesBrutas = lerJson(formData, "restricoes");
  const restricoesLidas = restricoesBrutas === undefined ? null : validarRestricoes(restricoesBrutas);
  if (restricoesLidas && !restricoesLidas.ok) return { erro: restricoesLidas.mensagem, valores };

  try {
    const retrato = await lerDadosLouvor(ministerio.valor, primeiroDiaDoMes(valores.datas[0]));
    if (!retrato) return { erro: "Ministério não encontrado.", valores };
    const pedido: Pedido = {
      consultaId: valores.consulta, datas: valores.datas, evento: valores.evento, horario: valores.horario,
      ministros: ministrosLidos.valor.map((m) => ({ pessoaId: m.pessoa, data: m.data })),
    };
    // As restrições do formulário valem já na conferência (sem gravar nada); só são gravadas ao gerar.
    const restricoesDoMes: RestricaoMes[] | null = restricoesLidas && restricoesLidas.ok
      ? restricoesLidas.valor.map((r) => r.tipo === "limite_participacoes"
        ? { tipo: r.tipo, pessoaId: r.pessoa, limitePreferido: r.limitePreferido, limiteMaximo: r.limiteMaximo }
        : r.tipo === "funcao_proibida"
          ? { tipo: r.tipo, pessoaId: r.pessoa, funcaoId: r.funcao }
          : { tipo: r.tipo, pessoaId: r.pessoa, funcaoId: r.funcao, datas: r.datas })
      : null;
    const dados = restricoesDoMes ? { ...retrato.dados, restricoesMes: restricoesDoMes } : retrato.dados;

    const validacao = validarPedido(dados, pedido);
    if (validacao.erros.length > 0) return { erros: validacao.erros, avisos: validacao.avisos, valores };
    const datasComRascunho = datasDoAviso(validacao.avisos, "datas_com_rascunho");
    const datasPublicadas = datasDoAviso(validacao.avisos, "datas_publicadas");
    const base = { avisos: validacao.avisos, datasComRascunho, datasPublicadas, valores };

    if (etapa === "conferir") return { etapa: "conferir", ...base };
    if (datasComRascunho.length > 0 && !confirmou) {
      return { etapa: "conferir", ...base, erro: "Confirme a substituição dos rascunhos para gerar." };
    }

    const mes = primeiroDiaDoMes(valores.datas[0]);
    if (restricoesDoMes) {
      const gravado = await salvarRestricoesMes(ministerio.valor, mes, restricoesDoMes);
      if (gravado.erro) return { etapa: "conferir", ...base, erro: traduzirErro(gravado.erro) };
    }
    const resultado = gerar(dados, pedido);
    const salvo = await salvarGeracao(
      ministerio.valor, valores.consulta, montarResultadoParaSalvar(resultado, pedido, mes), retrato.versao, retrato.versaoRegras.id, confirmou);
    if (salvo.erro) return { etapa: "conferir", ...base, erro: traduzirErro(salvo.erro) };
    const resposta = salvo.resposta;
    if (!resposta || !resposta.salva) {
      // Apareceu rascunho depois da conferência (outra pessoa criou): pede a confirmação de novo.
      return {
        etapa: "conferir", ...base,
        datasComRascunho: resposta?.datas_com_rascunho ?? datasComRascunho,
        datasPublicadas: resposta?.datas_publicadas ?? datasPublicadas,
        erro: "Surgiu um rascunho nessas datas. Confirme a substituição para gerar.",
      };
    }

    const nomes = new Map(dados.pessoas.map((p) => [p.id, p.nome]));
    const criadas = resultado.escalas.map((e) => e.data).filter((d) => !resposta.datas_puladas.includes(d));
    const idPorData = new Map(criadas.map((d, i) => [d, resposta.escalas[i] ?? null]));
    const comParticipacao = new Set<string>();
    for (const e of dados.escalas) {
      if (valores.datas.includes(e.data) && e.situacao === "rascunho") continue; // foi substituído
      for (const v of e.vagas) if (v.pessoaId) comParticipacao.add(v.pessoaId);
    }
    for (const e of resultado.escalas) for (const v of e.vagas) if (v.pessoaId) comParticipacao.add(v.pessoaId);

    const tela: ResultadoParaTela = {
      escalas: resultado.escalas.map((e) => ({
        data: e.data, escalaId: idPorData.get(e.data) ?? null,
        vagas: e.vagas.map((v) => ({ rotulo: v.rotulo, nome: v.pessoaId ? (nomes.get(v.pessoaId) ?? null) : null })),
      })),
      limitacoes: resultado.limitacoes.map((l) => ({ data: l.data, vaga: l.vaga ?? l.regra, motivo: l.motivo, gravidade: l.gravidade })),
      datasPuladas: [...new Set([...resultado.resumo.datasPuladas, ...resposta.datas_puladas])].sort(),
      flexibilizacoes: resultado.flexibilizacoes.map((f) => textoDaFlexibilizacao(f, (id) => nomes.get(id) ?? id)),
      semParticipacao: dados.pessoas.filter((p) => !comParticipacao.has(p.id)).map((p) => p.nome),
      versaoRegras: { numero: retrato.versaoRegras.numero, publicadaEm: retrato.versaoRegras.publicadaEm },
    };
    revalidatePath(`/ministerios/${ministerio.valor}/louvor`);
    revalidatePath(`/ministerios/${ministerio.valor}/escalas`);
    return { etapa: "resultado", valores, resultado: tela };
  } catch (e) {
    if (e instanceof ErroRegra || e instanceof ErroGeracao) return { erro: e.message, valores };
    if (e instanceof ErroDadosLouvor) return { erro: e.message, valores };
    throw e;
  }
}
