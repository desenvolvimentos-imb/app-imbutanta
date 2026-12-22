// Leituras dos cultos (031), sempre por funções do banco: QUEM vê o quê é decidido lá. Culto proibido e culto inexistente voltam IGUAIS (nulo).
import { criarClienteServidor } from "@/lib/supabase/server";
import type { CultoComPendencias, CultoDaEscala, CultoParaEscala, EquipeConfigurada, PaginaDoCulto, ProximoCulto } from "./tipos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ErroConsultaCultos extends Error {
  constructor() {
    super("Não foi possível carregar os cultos agora.");
    this.name = "ErroConsultaCultos";
  }
}

async function chamar<T>(nome: string, argumentos: Record<string, unknown> = {}): Promise<T> {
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
  return await chamar<PaginaDoCulto | null>("ler_culto", { p_ocorrencia: ocorrenciaId });
}

export async function meuProximoCulto(): Promise<ProximoCulto | null> {
  return await chamar<ProximoCulto | null>("meu_proximo_culto");
}

export async function organizoCultos(): Promise<boolean> {
  return (await chamar<boolean | null>("organizo_cultos")) === true;
}

/** Nulo para quem não organiza. */
export async function pendenciasCultos(): Promise<CultoComPendencias[] | null> {
  return await chamar<CultoComPendencias[] | null>("pendencias_cultos");
}

/** Nulo para quem não é administrador. */
export async function lerConfiguracaoDosCultos(): Promise<EquipeConfigurada[] | null> {
  return await chamar<EquipeConfigurada[] | null>("ler_configuracao_culto");
}

export async function cultosParaEscala(): Promise<CultoParaEscala[]> {
  return (await chamar<CultoParaEscala[] | null>("cultos_para_escala")) ?? [];
}

/** Culto ligado a cada escala que a pessoa lê, por id da escala. */
export async function cultosDasEscalas(escalaIds: string[]): Promise<Map<string, CultoDaEscala>> {
  if (escalaIds.length === 0) return new Map();
  const linhas = (await chamar<CultoDaEscala[] | null>("cultos_das_escalas", { p_escalas: escalaIds })) ?? [];
  return new Map(linhas.map((l) => [l.escala_id, l]));
}

export async function contarEscalasDoEvento(eventoId: string): Promise<number> {
  if (!UUID.test(eventoId)) return 0;
  return (await chamar<number | null>("contar_escalas_do_evento", { p_evento: eventoId })) ?? 0;
}
