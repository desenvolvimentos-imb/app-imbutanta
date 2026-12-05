// Leituras de sexo e telefone feitas no SERVIDOR. Quem pode ver o quê é decidido pelo BANCO (ADR 0021): a tabela é fechada e estas funções
// só devolvem o que `pode_ver_dados_de` libera. O telefone já sai formatado para a tela, junto do número padronizado para o link do WhatsApp.
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarTelefone } from "@/lib/telefone/exibir";
import { linkWhatsApp } from "@/lib/telefone/whatsapp";
import type { Sexo } from "./validacao";

export type MeusDados = {
  sexo: Sexo | null;
  telefone_e164: string | null;
  telefone_pais: string | null;
  maioridade_confirmada: boolean;
};

export type Contato = {
  perfil_id: string;
  sexo: Sexo | null;
  /** Telefone formatado para mostrar (ex.: (11) 95673-2628). Nulo se a pessoa ainda não informou. */
  telefone: string | null;
  /** Link que abre a conversa no WhatsApp. Nulo sem telefone. */
  whatsapp: string | null;
};

/** Erro com mensagem segura; o detalhe técnico vai só para o log do servidor. */
export class ErroDadosPessoais extends Error {
  constructor() {
    super("Não foi possível carregar os dados agora.");
    this.name = "ErroDadosPessoais";
  }
}

type Linha = { perfil_id: string; sexo: Sexo | null; telefone_e164: string | null; telefone_pais: string | null };

function paraContato(l: Linha): Contato {
  return {
    perfil_id: l.perfil_id,
    sexo: l.sexo,
    telefone: formatarTelefone(l.telefone_e164, l.telefone_pais),
    whatsapp: linkWhatsApp(l.telefone_e164),
  };
}

export async function verMeusDados(): Promise<MeusDados> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ver_meus_dados");
  if (error) {
    console.error("[perfil] falha ao ler os próprios dados", error.message);
    throw new ErroDadosPessoais();
  }
  const d = (data ?? {}) as Partial<MeusDados>;
  return {
    sexo: d.sexo ?? null,
    telefone_e164: d.telefone_e164 ?? null,
    telefone_pais: d.telefone_pais ?? null,
    maioridade_confirmada: d.maioridade_confirmada ?? false,
  };
}

/** Contatos dos participantes de um ministério: só vem algo para quem gerencia o ministério (o banco devolve zero linhas aos demais). */
export async function listarContatosMinisterio(ministerioId: string): Promise<Map<string, Contato>> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("listar_contatos_ministerio", { p_ministerio: ministerioId });
  if (error) {
    console.error("[perfil] falha ao listar contatos do ministério", error.message);
    throw new ErroDadosPessoais();
  }
  return new Map(((data ?? []) as Linha[]).map((l) => [l.perfil_id, paraContato(l)]));
}

/** Contatos de todas as pessoas aprovadas: só o administrador recebe linhas. */
export async function listarContatosAprovados(): Promise<Map<string, Contato>> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("listar_contatos_aprovados");
  if (error) {
    console.error("[perfil] falha ao listar contatos das pessoas aprovadas", error.message);
    throw new ErroDadosPessoais();
  }
  return new Map(((data ?? []) as Linha[]).map((l) => [l.perfil_id, paraContato(l)]));
}
