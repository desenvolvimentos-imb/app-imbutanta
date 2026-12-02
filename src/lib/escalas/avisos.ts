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
  /** Código da regra (006: pode ser um limite criado pelo líder, não só os dois da 005). */
  regra: string;
  pessoaId: string;
  pessoa: string;
  /** Limite por função: a função e o máximo por mês (o Vocal 3 da 005 é "Vocal 3" e 1). */
  funcao?: string;
  maximo?: number;
  /** Limite mensal por pessoa (rígido): o teto de participações no mês. */
  limite?: number;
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
    const registro = "Se continuar, isso fica registrado como exceção feita por você.";
    if (aviso.regra === "uma_funcao_por_culto") {
      return `${aviso.pessoa} ficaria com duas vagas neste culto sem exceção de acúmulo cadastrada; o limite obrigatório é de uma vaga por culto. ${registro}`;
    }
    if (aviso.limite !== undefined) {
      return `${aviso.pessoa} passaria do limite obrigatório de ${aviso.limite} participações por mês. ${registro}`;
    }
    const funcao = aviso.funcao ?? "Vocal 3";
    const maximo = aviso.maximo ?? 1;
    return `${aviso.pessoa} tem ${funcao} como função e já foi escalada neste mês; o limite obrigatório é de ${maximo === 1 ? "uma vez" : `${maximo} vezes`} por mês. ${registro}`;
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
      a.tipo === "limite_regra" && typeof a.regra === "string" && /^[a-z][a-z0-9_]{1,59}$/.test(a.regra)
      && typeof a.pessoaId === "string" && typeof a.pessoa === "string"
    ) {
      avisos.push({
        tipo: "limite_regra", regra: a.regra, pessoaId: a.pessoaId, pessoa: a.pessoa,
        ...(typeof a.funcao === "string" ? { funcao: a.funcao } : {}),
        ...(typeof a.maximo === "number" ? { maximo: a.maximo } : {}),
        ...(typeof a.limite === "number" ? { limite: a.limite } : {}),
      });
    }
  }
  return avisos;
}
