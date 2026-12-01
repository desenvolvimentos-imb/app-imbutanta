// Avisos ao líder ao escalar (ou ao aprovar uma troca). Eles NÃO bloqueiam: o líder pode continuar
// (FR-017, FR-018, FR-034). O servidor calcula os avisos; aqui ficam os tipos e os textos.

export type AvisoOutroMinisterio = {
  tipo: "outro_ministerio";
  ministerio: string;
  evento: string;
  /** "HH:MM" (ou "HH:MM:SS"). O horário só é informado, nunca comparado. */
  horario: string;
};

export type AvisoSemAptidao = { tipo: "sem_aptidao"; funcao: string };

/** A data da escala está numa consulta de disponibilidade do ministério (004) e a pessoa não confirmou. */
export type AvisoSemDisponibilidade = { tipo: "sem_disponibilidade"; resposta: "indisponivel" | "sem_resposta" };

/**
 * A edição ultrapassa um limite OBRIGATÓRIO do Louvor (005, RF-041): segunda participação de pessoa de
 * Vocal 3 no mês, ou duas vagas no mesmo culto sem exceção de acúmulo. O aviso é calculado no app (motor
 * do Louvor) e, se o líder continuar, vira "exceção feita pelo líder".
 */
export type AvisoLimiteRegra = {
  tipo: "limite_regra";
  regra: "vocal3_complementar" | "uma_funcao_por_culto";
  pessoaId: string;
  pessoa: string;
};

export type Aviso = AvisoOutroMinisterio | AvisoSemAptidao | AvisoSemDisponibilidade | AvisoLimiteRegra;

/** Frase exigida pela especificação para o conflito entre ministérios. */
export const TEXTO_OUTRO_MINISTERIO = "participante já escalado em outro ministério neste mesmo dia";

/** Texto completo do aviso, em uma frase que o líder entende sem explicação. */
export function textoDoAviso(aviso: Aviso): string {
  if (aviso.tipo === "outro_ministerio") {
    return `${TEXTO_OUTRO_MINISTERIO}: ${aviso.ministerio}, ${aviso.evento}, às ${aviso.horario.slice(0, 5)}.`;
  }
  if (aviso.tipo === "sem_disponibilidade") {
    return aviso.resposta === "indisponivel"
      ? "Esta pessoa marcou que está indisponível nesta data."
      : "Esta pessoa ainda não respondeu sobre esta data.";
  }
  if (aviso.tipo === "limite_regra") {
    return aviso.regra === "vocal3_complementar"
      ? `${aviso.pessoa} tem Vocal 3 como função e já foi escalada neste mês; o limite obrigatório é de uma vez por mês. Se continuar, isso fica registrado como exceção feita por você.`
      : `${aviso.pessoa} ficaria com duas vagas neste culto sem exceção de acúmulo cadastrada; o limite obrigatório é de uma vaga por culto. Se continuar, isso fica registrado como exceção feita por você.`;
  }
  return `Esta pessoa não está apta para a função ${aviso.funcao}.`;
}

/** Aceita o que veio do banco (jsonb) e devolve só avisos bem formados. */
export function lerAvisos(bruto: unknown): Aviso[] {
  if (!Array.isArray(bruto)) return [];
  const avisos: Aviso[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    if (a.tipo === "outro_ministerio" && typeof a.ministerio === "string" && typeof a.evento === "string" && typeof a.horario === "string") {
      avisos.push({ tipo: "outro_ministerio", ministerio: a.ministerio, evento: a.evento, horario: a.horario });
    } else if (a.tipo === "sem_aptidao" && typeof a.funcao === "string") {
      avisos.push({ tipo: "sem_aptidao", funcao: a.funcao });
    } else if (a.tipo === "sem_disponibilidade" && (a.resposta === "indisponivel" || a.resposta === "sem_resposta")) {
      avisos.push({ tipo: "sem_disponibilidade", resposta: a.resposta });
    } else if (
      a.tipo === "limite_regra" && (a.regra === "vocal3_complementar" || a.regra === "uma_funcao_por_culto")
      && typeof a.pessoaId === "string" && typeof a.pessoa === "string"
    ) {
      avisos.push({ tipo: "limite_regra", regra: a.regra, pessoaId: a.pessoaId, pessoa: a.pessoa });
    }
  }
  return avisos;
}
