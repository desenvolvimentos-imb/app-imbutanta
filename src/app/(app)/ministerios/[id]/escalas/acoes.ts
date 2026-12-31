"use server";
// Escalas e vagas (FR-005 a FR-018). A regra de verdade está nas funções SQL (só o gestor, datas,
// função ativa, participante do ministério, avisos); aqui validamos o formato e repassamos,
// traduzindo os erros.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { lerAlertas, textoDoAlerta, type AlertaCombinado } from "@/lib/escalas/alertas";
import { lerEscala } from "@/lib/escalas/consultas";
import { alertasDeEdicao, combinadosDesfeitos, type AlertaLimiteRegra } from "@/lib/louvor/alertas-edicao";
import { lerDadosLouvor, ministerioTemGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import type { EstadoVaga } from "@/lib/escalas/estado";
import {
  validarData, validarEscala, validarEvento, validarHorario, validarId, validarObservacao, validarRotulo,
} from "@/lib/escalas/validacao";

function atualizar(ministerioId: string, escalaId?: string) {
  revalidatePath(`/ministerios/${ministerioId}`);
  revalidatePath(`/ministerios/${ministerioId}/resultado`);
  if (escalaId) revalidatePath(`/ministerios/${ministerioId}/escalas/${escalaId}`);
  revalidatePath("/minhas-escalas");
}

function valoresEscala(formData: FormData) {
  const texto = (campo: string) => String(formData.get(campo) ?? "");
  return { evento: texto("evento"), data: texto("data"), horario: texto("horario"), observacao: texto("observacao") };
}

function errosEscala(formData: FormData): { erros: Record<string, string> } | null {
  const erros: Record<string, string> = {};
  const verificacoes = [
    ["evento", validarEvento(formData.get("evento"))],
    ["data", validarData(formData.get("data"))],
    ["horario", validarHorario(formData.get("horario"))],
    ["observacao", validarObservacao(formData.get("observacao"))],
  ] as const;
  for (const [campo, resultado] of verificacoes) {
    if (!resultado.ok) erros[campo] = resultado.mensagem;
  }
  return Object.keys(erros).length > 0 ? { erros } : null;
}

/** Escala de um culto (031): data, horário e, sem nome digitado, o título vêm dele. */
async function criarDeCulto(ministerioId: string, culto: string, valores: ReturnType<typeof valoresEscala>): Promise<EstadoForm> {
  const id = validarId(culto);
  if (!id.ok) return { erro: "Culto não encontrado.", valores };
  const nome = valores.evento.trim() ? validarEvento(valores.evento) : null;
  const observacao = validarObservacao(valores.observacao);
  if (nome && !nome.ok) return { erros: { evento: nome.mensagem }, valores };
  if (!observacao.ok) return { erros: { observacao: observacao.mensagem }, valores };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("criar_escala_de_culto", {
    p_ministerio: ministerioId, p_ocorrencia: id.valor, p_evento: nome?.ok ? nome.valor : "", p_observacao: observacao.valor,
  });
  if (error || !data) return { erro: traduzirErro(error), valores };
  atualizar(ministerioId);
  redirect(`/ministerios/${ministerioId}/escalas/${(data as { id: string }).id}`);
}

export async function criarEscala(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const valores = valoresEscala(formData);
  if (!ministerio.ok) return { erro: "Ministério não encontrado.", valores };
  const culto = String(formData.get("culto") ?? "");
  if (culto) return criarDeCulto(ministerio.valor, culto, valores);
  const invalido = errosEscala(formData);
  if (invalido) return { ...invalido, valores };
  const dados = validarEscala(valores);
  if (!dados.ok) return { erro: dados.mensagem, valores };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("criar_escala", {
    p_ministerio: ministerio.valor,
    p_evento: dados.valor.evento,
    p_data: dados.valor.data,
    p_horario: dados.valor.horario,
    p_observacao: dados.valor.observacao,
  });
  if (error || !data) return { erro: traduzirErro(error), valores };
  atualizar(ministerio.valor);
  // `redirect` lança uma exceção especial do Next.js: precisa ficar fora de try/catch.
  redirect(`/ministerios/${ministerio.valor}/escalas/${(data as { id: string }).id}`);
}

export async function editarEscala(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const escala = validarId(formData.get("escala"));
  const valores = valoresEscala(formData);
  if (!ministerio.ok || !escala.ok) return { erro: "Escala não encontrada.", valores };
  const invalido = errosEscala(formData);
  if (invalido) return { ...invalido, valores };
  const dados = validarEscala(valores);
  if (!dados.ok) return { erro: dados.mensagem, valores };

  const supabase = await criarClienteServidor();
  // Culto escolhido ou desfeito (031): liga primeiro, para `editar_escala` já manter a data e o horário do culto.
  const culto = String(formData.get("culto") ?? "");
  if (formData.has("culto") && culto !== String(formData.get("culto_atual") ?? "")) {
    const id = culto ? validarId(culto) : null;
    if (id && !id.ok) return { erro: "Culto não encontrado.", valores };
    const { error } = await supabase.rpc("ligar_escala_ao_culto", { p_escala: escala.valor, p_ocorrencia: id?.ok ? id.valor : null });
    if (error) return { erro: traduzirErro(error), valores };
  }
  const { error } = await supabase.rpc("editar_escala", {
    p_escala: escala.valor,
    p_evento: dados.valor.evento,
    p_data: dados.valor.data,
    p_horario: dados.valor.horario,
    p_observacao: dados.valor.observacao,
  });
  atualizar(ministerio.valor, escala.valor);
  if (error) return { erro: traduzirErro(error), valores };
  return { info: "Alterações salvas." };
}

/**
 * Cria ou altera uma vaga. Quando há avisos (outro ministério no mesmo dia, falta de aptidão), o
 * banco NÃO grava e devolve os avisos; o líder decide continuar e o formulário reenvia com `ciente`.
 */
export async function salvarVaga(_anterior: EstadoVaga, formData: FormData): Promise<EstadoVaga> {
  const ministerio = validarId(formData.get("ministerio"));
  const escala = validarId(formData.get("escala"));
  const funcao = validarId(formData.get("funcao"));
  const rotulo = validarRotulo(formData.get("rotulo"));
  const vagaBruta = String(formData.get("vaga") ?? "");
  const pessoaBruta = String(formData.get("pessoa") ?? "");
  const vaga = vagaBruta ? validarId(vagaBruta) : null;
  const pessoa = pessoaBruta ? validarId(pessoaBruta) : null;
  const ciente = formData.get("ciente") === "1";

  if (!ministerio.ok || !escala.ok || (vaga && !vaga.ok) || (pessoa && !pessoa.ok)) return { erro: "Vaga não encontrada." };
  if (!funcao.ok) return { erros: { funcao: "Escolha a função da vaga." } };
  if (!rotulo.ok) return { erros: { rotulo: rotulo.mensagem } };

  const supabase = await criarClienteServidor();

  // Louvor (005): se a edição ultrapassar um limite OBRIGATÓRIO (Vocal 3 no mês, duas vagas no culto sem
  // exceção), avisa e só grava com a ciência do líder; ao gravar, registra a exceção feita por ele. O
  // cálculo é do motor do Louvor (uma regra, um lugar); o banco só guarda a marca.
  let limite: AlertaLimiteRegra[] = [];
  // O que a troca desfaz sem ser limite (037): só avisa. A folha de troca do mês já mostrou esses avisos antes do toque.
  let combinados: AlertaCombinado[] = [];
  if ((pessoa?.ok || vaga?.ok) && (await ministerioTemGeracao(ministerio.valor))) {
    try {
      const detalhe = await lerEscala(escala.valor);
      const retrato = detalhe ? await lerDadosLouvor(ministerio.valor, primeiroDiaDoMes(detalhe.escala.data)) : null;
      if (retrato) {
        const edicao = {
          escalaId: escala.valor, vagaId: vaga?.ok ? vaga.valor : null, funcaoId: funcao.valor,
          rotulo: rotulo.valor, pessoaId: pessoa?.ok ? pessoa.valor : null,
        };
        limite = pessoa?.ok ? alertasDeEdicao(retrato.dados, edicao) : [];
        combinados = formData.get("ciente_combinados") === "1" ? [] : combinadosDesfeitos(retrato.dados, edicao);
      }
    } catch (e) {
      // Sem o retrato do Louvor a edição segue pelo caminho normal da 003 (o banco confere o resto).
      console.error("[louvor] alerta de edição indisponível", e instanceof Error ? e.message : e);
    }
  }
  if (limite.length + combinados.length > 0 && !ciente) {
    // Mostra, JUNTO com o aviso de limite, os avisos do servidor (aptidão, disponibilidade, outro ministério).
    const { data: doServidor } = pessoa?.ok
      ? await supabase.rpc("alertas_da_vaga", { p_escala: escala.valor, p_perfil: pessoa.valor, p_funcao: funcao.valor })
      : { data: [] };
    return {
      alertas: [...lerAlertas(doServidor), ...limite, ...combinados],
      valores: { funcao: funcao.valor, rotulo: rotulo.valor, pessoa: pessoa?.ok ? pessoa.valor : "" },
    };
  }

  const { data, error } = await supabase.rpc("salvar_vaga", {
    p_escala: escala.valor,
    p_vaga: vaga?.ok ? vaga.valor : null,
    p_funcao: funcao.valor,
    p_rotulo: rotulo.valor,
    p_perfil: pessoa?.ok ? pessoa.valor : null,
    p_ciente: ciente,
  });
  atualizar(ministerio.valor, escala.valor);
  if (error) return { erro: traduzirErro(error) };

  const resultado = data as { salvo: boolean; alertas?: unknown };
  // Devolve os valores digitados: o React limpa o formulário depois de cada ação, e o líder precisa
  // reenviar exatamente a mesma vaga ao tocar em "Continuar mesmo assim".
  if (!resultado.salvo) {
    return {
      alertas: lerAlertas(resultado.alertas),
      valores: { funcao: funcao.valor, rotulo: rotulo.valor, pessoa: pessoa?.ok ? pessoa.valor : "" },
    };
  }
  // Gravou com a ciência do líder: registra as exceções aceitas (aparecem na conferência e no relatório).
  if (limite.length > 0) {
    for (const alerta of limite) {
      const { error: erroExcecao } = await supabase.rpc("registrar_excecao_lider", {
        p_escala: escala.valor, p_perfil: alerta.pessoaId, p_regra: alerta.regra,
      });
      if (erroExcecao) {
        return { erro: `A vaga foi salva, mas não foi possível registrar a exceção feita por você: ${traduzirErro(erroExcecao)}` };
      }
    }
    atualizar(ministerio.valor, escala.valor);
    revalidatePath(`/ministerios/${ministerio.valor}/resultado`);
  }
  // Informação que não pede confirmação (031): a pessoa também serve em outro culto no mesmo dia.
  const informacoes = lerAlertas(resultado.alertas).filter((a) => a.tipo === "outro_culto_no_dia").map(textoDoAlerta);
  return { info: ["Vaga salva.", ...informacoes].join(" ") };
}

export async function removerVaga(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const escala = validarId(formData.get("escala"));
  const vaga = validarId(formData.get("vaga"));
  if (!ministerio.ok || !escala.ok || !vaga.ok) return { erro: "Vaga não encontrada." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("remover_vaga", { p_vaga: vaga.valor });
  atualizar(ministerio.valor, escala.valor);
  return error ? { erro: traduzirErro(error) } : {};
}

async function mudarSituacao(formData: FormData, rpc: "publicar_escala" | "cancelar_escala"): Promise<EstadoForm> {
  const ministerio = validarId(formData.get("ministerio"));
  const escala = validarId(formData.get("escala"));
  if (!ministerio.ok || !escala.ok) return { erro: "Escala não encontrada." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(rpc, { p_escala: escala.valor });
  atualizar(ministerio.valor, escala.valor);
  return error ? { erro: traduzirErro(error) } : {};
}

export async function publicarEscala(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  return mudarSituacao(formData, "publicar_escala");
}

export async function cancelarEscala(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  return mudarSituacao(formData, "cancelar_escala");
}
