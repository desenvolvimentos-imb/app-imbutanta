// Leituras dos relatórios feitas no servidor (feature 020). Aqui NÃO há regra de acesso: cada função `relatorio_*` do banco confere quem chama (administrador ou
// líder do ministério) antes de tudo. Nada é guardado e nada é registrado sobre quem consultou: não há `insert` nem log de escopo, pessoa ou período.
//
// A lista nominal do equilíbrio das escalas fica em `equilibrio.ts`, de propósito FORA deste arquivo: a planilha e a impressão importam só este, então não têm
// como chegar a nomes (um teste confere).
import { criarClienteServidor } from "@/lib/supabase/server";
import { traduzirErro } from "./erros";
import {
  ESCOPO_TODOS,
  type ConsultaDisponibilidade,
  type Estudos,
  type LinhaVisaoGeral,
  type Pedido,
  type Pendencia,
  type RespostaResumo,
  type Resumo,
} from "./tipos";

type Cliente = Awaited<ReturnType<typeof criarClienteServidor>>;

async function chamar<T>(supabase: Cliente, origem: string, funcao: string, argumentos: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(funcao, argumentos);
  if (error) throw traduzirErro(origem, error.message);
  return data as T;
}

export async function buscarResumo(supabase: Cliente, p: Pedido): Promise<Resumo> {
  return chamar<Resumo>(supabase, "ler o resumo", "relatorio_resumo", { p_ministerio: p.escopo, p_de: p.de, p_ate: p.ate });
}

export async function buscarPendencias(supabase: Cliente, p: Pedido): Promise<Pendencia[]> {
  return (await chamar<Pendencia[] | null>(supabase, "ler as pendências", "relatorio_pendencias", { p_ministerio: p.escopo })) ?? [];
}

export async function buscarDisponibilidade(supabase: Cliente, p: Pedido): Promise<ConsultaDisponibilidade[]> {
  return (
    (await chamar<ConsultaDisponibilidade[] | null>(supabase, "ler a disponibilidade", "relatorio_disponibilidade", { p_ministerio: p.escopo, p_de: p.de, p_ate: p.ate })) ?? []
  );
}

export async function buscarEstudos(supabase: Cliente, p: Pedido): Promise<Estudos> {
  return chamar<Estudos>(supabase, "ler estudos e trilhas", "relatorio_estudos", { p_ministerio: p.escopo });
}

export async function buscarVisaoGeral(supabase: Cliente, p: Pedido): Promise<LinhaVisaoGeral[]> {
  return (await chamar<LinhaVisaoGeral[] | null>(supabase, "ler a visão geral", "relatorio_visao_geral", { p_de: p.de, p_ate: p.ate })) ?? [];
}

/** O bloco "resumo": para um ministério, os cartões; para "todos" (só administrador), a tabela da visão geral. */
export async function carregarResumo(p: Pedido): Promise<RespostaResumo> {
  const supabase = await criarClienteServidor();
  if (p.escopo === ESCOPO_TODOS) return { de: p.de, ate: p.ate, visaoGeral: await buscarVisaoGeral(supabase, p) };
  return { de: p.de, ate: p.ate, resumo: await buscarResumo(supabase, p) };
}

/** Tudo o que a planilha e a impressão mostram: só números agregados. Nenhuma função daqui devolve pessoa. */
export type RelatorioSemNomes = {
  de: string;
  ate: string;
  escopoNome: string;
  resumo: Resumo | null;
  visaoGeral: LinhaVisaoGeral[] | null;
  pendencias: Pendencia[];
  disponibilidade: ConsultaDisponibilidade[];
  estudos: Estudos | null;
};

export async function carregarRelatorioSemNomes(p: Pedido, escopoNome: string): Promise<RelatorioSemNomes> {
  const supabase = await criarClienteServidor();
  if (p.escopo === ESCOPO_TODOS) {
    return { de: p.de, ate: p.ate, escopoNome, resumo: null, visaoGeral: await buscarVisaoGeral(supabase, p), pendencias: [], disponibilidade: [], estudos: null };
  }
  const [resumo, pendencias, disponibilidade, estudos] = await Promise.all([
    buscarResumo(supabase, p),
    buscarPendencias(supabase, p),
    buscarDisponibilidade(supabase, p),
    buscarEstudos(supabase, p),
  ]);
  return { de: p.de, ate: p.ate, escopoNome, resumo, visaoGeral: null, pendencias, disponibilidade, estudos };
}

/** O nome do escopo para o título do arquivo e da impressão. Só nome de ministério (nunca de pessoa). */
export async function nomeDoEscopo(escopo: string): Promise<string> {
  if (escopo === ESCOPO_TODOS) return "Todos os ministérios";
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("ministerios").select("nome").eq("id", escopo).maybeSingle();
  return (data as { nome: string } | null)?.nome ?? "Ministério";
}

export type EscopoPermitido = { id: string; nome: string };

/** Os ministérios que a pessoa pode ver no relatório: o administrador, todos os ativos; o líder, os que lidera. O banco decide de novo a cada pedido. */
export async function listarEscopos(administrador: boolean): Promise<EscopoPermitido[]> {
  const supabase = await criarClienteServidor();
  if (administrador) {
    const { data, error } = await supabase.from("ministerios").select("id, nome").eq("ativo", true);
    if (error) throw traduzirErro("listar os ministérios", error.message);
    return ordenar((data ?? []) as EscopoPermitido[]);
  }
  const { data, error } = await supabase.rpc("ministerios_que_lidero");
  if (error) throw traduzirErro("listar os ministérios que a pessoa lidera", error.message);
  return ordenar((data ?? []) as EscopoPermitido[]);
}

const ordenar = (lista: EscopoPermitido[]) => [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
