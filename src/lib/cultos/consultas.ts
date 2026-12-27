// Leituras dos cultos (031), sempre por funções do banco: QUEM vê o quê é decidido lá. Culto proibido e culto inexistente voltam IGUAIS (nulo).
import { criarClienteServidor } from "@/lib/supabase/server";
import type { ApoioDaFolha, Folha, ModeloDeCulto, SituacaoDoAviso } from "./folha";
import type { CultoDoMinisterio } from "./aba";
import type { LembreteDeCulto } from "./lembretes";
import type { CultoComPendencias, CultoDaEscala, CultoParaEscala, PaginaDoCulto, ProximoCulto } from "./tipos";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ErroConsultaCultos extends Error {
  constructor() {
    super("Não foi possível carregar os cultos agora.");
    this.name = "ErroConsultaCultos";
  }
}

export async function chamarCultos<T>(nome: string, argumentos: Record<string, unknown> = {}): Promise<T> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(nome, argumentos);
  if (error) {
    console.error(`[cultos] falha em ${nome}`, error.message);
    throw new ErroConsultaCultos();
  }
  return data as T;
}

export async function lerCulto(ocorrenciaId: string): Promise<PaginaDoCulto | null> {
  if (!UUID.test(ocorrenciaId)) return null;
  return await chamarCultos<PaginaDoCulto | null>("ler_culto", { p_ocorrencia: ocorrenciaId });
}

export async function meuProximoCulto(): Promise<ProximoCulto | null> {
  return await chamarCultos<ProximoCulto | null>("meu_proximo_culto");
}

export async function organizoCultos(): Promise<boolean> {
  return (await chamarCultos<boolean | null>("organizo_cultos")) === true;
}

/** Nulo para quem não organiza. */
export async function pendenciasCultos(): Promise<CultoComPendencias[] | null> {
  return await chamarCultos<CultoComPendencias[] | null>("pendencias_cultos");
}

/** Os próximos cultos com o que cabe ao ministério (035). Vazio para quem não participa dele nem o gere. */
export async function cultosDoMinisterio(ministerioId: string): Promise<CultoDoMinisterio[]> {
  return (await chamarCultos<CultoDoMinisterio[] | null>("cultos_do_ministerio", { p_ministerio: ministerioId })) ?? [];
}

/** O que falta nos cultos dos próximos sete dias e cabe a esta pessoa (035). */
export async function lembretesDosCultos(): Promise<LembreteDeCulto[]> {
  return (await chamarCultos<LembreteDeCulto[] | null>("lembretes_dos_cultos")) ?? [];
}

export async function cultosParaEscala(): Promise<CultoParaEscala[]> {
  return (await chamarCultos<CultoParaEscala[] | null>("cultos_para_escala")) ?? [];
}

/** Culto ligado a cada escala que a pessoa lê, por id da escala. */
export async function cultosDasEscalas(escalaIds: string[]): Promise<Map<string, CultoDaEscala>> {
  if (escalaIds.length === 0) return new Map();
  const linhas = (await chamarCultos<CultoDaEscala[] | null>("cultos_das_escalas", { p_escalas: escalaIds })) ?? [];
  return new Map(linhas.map((l) => [l.escala_id, l]));
}

export async function contarEscalasDoEvento(eventoId: string): Promise<number> {
  if (!UUID.test(eventoId)) return 0;
  return (await chamarCultos<number | null>("contar_escalas_do_evento", { p_evento: eventoId })) ?? 0;
}

// ─── Folha do culto (032 a 034) ───
export async function lerFolha(ocorrenciaId: string): Promise<Folha | null> {
  return UUID.test(ocorrenciaId) ? await chamarCultos<Folha | null>("ler_folha_culto", { p_ocorrencia: ocorrenciaId }) : null;
}

/** Pessoas, modelos e cultos anteriores para montar a folha. Nulo para quem não organiza. */
export async function lerApoioDaFolha(ocorrenciaId: string): Promise<ApoioDaFolha | null> {
  return UUID.test(ocorrenciaId) ? await chamarCultos<ApoioDaFolha | null>("apoio_da_folha", { p_ocorrencia: ocorrenciaId }) : null;
}

/** Nulo para quem não organiza. */
export const listarModelos = () => chamarCultos<ModeloDeCulto[] | null>("listar_modelos_culto");

/** Nulo para quem não organiza. */
export const lerSituacaoDoAviso = (ocorrenciaId: string) => chamarCultos<SituacaoDoAviso | null>("situacao_do_aviso", { p_ocorrencia: ocorrenciaId });
