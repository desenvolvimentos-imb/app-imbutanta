// Apoio dos e2e da Agenda (024): cria eventos FICTÍCIOS direto no banco local (chave de serviço) e limpa no fim.
// A regra de quem pode criar é provada nos testes do banco; aqui só se monta o cenário que a tela vai mostrar.
import { clienteAdmin } from "../ajuda/admin";

export type EventoDeTeste = {
  titulo: string;
  /** AAAA-MM-DD */
  data: string;
  ministerioId?: string | null;
  tipo?: "culto" | "reuniao" | "estudo" | "especial" | "outro";
  horaInicio?: string | null;
  horaFim?: string | null;
  diaInteiro?: boolean;
  local?: string | null;
  descricao?: string | null;
  soLideranca?: boolean;
  permiteReacoes?: boolean;
  pedePresenca?: boolean;
  cancelada?: boolean;
};

/** Data de hoje (Brasília) somada de `dias`, no formato AAAA-MM-DD. */
export function dataEmDias(dias: number): string {
  const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Cria um evento de uma ocorrência só. Devolve os ids e a função `limpar` (apaga o evento; reações e presenças saem junto). */
export async function criarEventoDeTeste(e: EventoDeTeste) {
  const admin = clienteAdmin();
  const { data: ev, error } = await admin
    .from("eventos")
    .insert({
      ministerio_id: e.ministerioId ?? null,
      titulo: e.titulo,
      tipo: e.tipo ?? "reuniao",
      local: e.local ?? null,
      descricao: e.descricao ?? null,
      so_lideranca: e.soLideranca ?? false,
      permite_reacoes: e.permiteReacoes ?? true,
      pede_presenca: e.pedePresenca ?? false,
      repeticao: "nao_repete",
      primeira_data: e.data,
    })
    .select("id")
    .single();
  if (error) throw error;
  const { data: oc, error: erroOc } = await admin
    .from("ocorrencias_evento")
    .insert({
      evento_id: ev.id,
      data: e.data,
      hora_inicio: e.diaInteiro ? null : (e.horaInicio ?? "19:00"),
      hora_fim: e.diaInteiro ? null : (e.horaFim ?? "20:00"),
      dia_inteiro: e.diaInteiro ?? false,
      cancelada: e.cancelada ?? false,
    })
    .select("id")
    .single();
  if (erroOc) throw erroOc;
  return {
    eventoId: ev.id as string,
    ocorrenciaId: oc.id as string,
    limpar: async () => {
      await admin.from("eventos").delete().eq("id", ev.id);
    },
  };
}
