// Avisos ao líder ao escalar (ou ao aprovar uma troca). Eles NÃO bloqueiam: o líder pode continuar
// (FR-017, FR-018, FR-034). O servidor calcula os avisos; aqui ficam os tipos e os textos.

export type AlertaOutroMinisterio = {
  tipo: "outro_ministerio";
  ministerio: string;
  evento: string;
  /** "HH:MM" (ou "HH:MM:SS"). O horário só é informado, nunca comparado. */
  horario: string;
};

export type AlertaSemAptidao = { tipo: "sem_aptidao"; funcao: string };

/** A data da escala está numa consulta de disponibilidade do ministério (004) e a pessoa não confirmou. */
export type AlertaSemDisponibilidade = { tipo: "sem_disponibilidade"; resposta: "indisponivel" | "sem_resposta" };

/**
 * A edição ultrapassa um limite OBRIGATÓRIO do Louvor (005, RF-041): segunda participação de pessoa de
 * Vocal 3 no mês, ou duas vagas no mesmo culto sem exceção de acúmulo. O aviso é calculado no app (motor
 * do Louvor) e, se o líder continuar, vira "exceção feita pelo líder".
 */
export type AlertaLimiteRegra = {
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

/**
 * A troca desfaz algo que o gerador respeitou (037): a composição de vozes, quem só serve com outra pessoa, ou passa do limite de vezes no mês.
 * Só avisa: não vira "exceção feita pelo líder".
 */
export type AlertaCombinado = { tipo: "combinado"; texto: string };

/** A pessoa já está em uma escala publicada de outra equipe neste culto (031, FR-025). */
export type AlertaOutraEquipeNoCulto = { tipo: "outra_equipe_no_culto"; ministerio: string; evento: string; horario: string };

/** Serve em outro culto no mesmo dia (031, FR-026): só informa. */
export type AlertaOutroCultoNoDia = { tipo: "outro_culto_no_dia"; ministerio: string; evento: string; horario: string };

export type Alerta = AlertaOutraEquipeNoCulto | AlertaOutroCultoNoDia | AlertaOutroMinisterio | AlertaSemAptidao | AlertaSemDisponibilidade | AlertaLimiteRegra | AlertaCombinado;

/** Frase exigida pela especificação para o conflito entre ministérios. */
export const TEXTO_OUTRO_MINISTERIO = "participante já escalado em outro ministério neste mesmo dia";

/** Texto completo do aviso, em uma frase que o líder entende sem explicação. */
export function textoDoAlerta(alerta: Alerta): string {
  if (alerta.tipo === "combinado") return alerta.texto;
  if (alerta.tipo === "outra_equipe_no_culto") {
    return `Esta pessoa já está na escala de outra equipe neste mesmo culto: ${alerta.ministerio}.`;
  }
  if (alerta.tipo === "outro_culto_no_dia") {
    return `Para saber: esta pessoa também serve em outro culto no mesmo dia (${alerta.ministerio}, ${alerta.evento}, às ${alerta.horario.slice(0, 5)}).`;
  }
  if (alerta.tipo === "outro_ministerio") {
    return `${TEXTO_OUTRO_MINISTERIO}: ${alerta.ministerio}, ${alerta.evento}, às ${alerta.horario.slice(0, 5)}.`;
  }
  if (alerta.tipo === "sem_disponibilidade") {
    return alerta.resposta === "indisponivel"
      ? "Esta pessoa marcou que está indisponível nesta data."
      : "Esta pessoa ainda não respondeu sobre esta data.";
  }
  if (alerta.tipo === "limite_regra") {
    const registro = "Se continuar, isso fica registrado como exceção feita por você.";
    if (alerta.regra === "uma_funcao_por_culto") {
      return `${alerta.pessoa} ficaria com duas vagas neste culto sem exceção de acúmulo cadastrada; o limite obrigatório é de uma vaga por culto. ${registro}`;
    }
    if (alerta.limite !== undefined) {
      return `${alerta.pessoa} passaria do limite obrigatório de ${alerta.limite} participações por mês. ${registro}`;
    }
    const funcao = alerta.funcao ?? "Vocal 3";
    const maximo = alerta.maximo ?? 1;
    return `${alerta.pessoa} tem ${funcao} como função e já foi escalada neste mês; o limite obrigatório é de ${maximo === 1 ? "uma vez" : `${maximo} vezes`} por mês. ${registro}`;
  }
  return `Esta pessoa não está apta para a função ${alerta.funcao}.`;
}

/** Aceita o que veio do banco (jsonb) e devolve só avisos bem formados. */
export function lerAlertas(bruto: unknown): Alerta[] {
  if (!Array.isArray(bruto)) return [];
  const alertas: Alerta[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    if ((a.tipo === "outra_equipe_no_culto" || a.tipo === "outro_culto_no_dia") && typeof a.ministerio === "string" && typeof a.evento === "string" && typeof a.horario === "string") {
      alertas.push({ tipo: a.tipo, ministerio: a.ministerio, evento: a.evento, horario: a.horario });
    } else if (a.tipo === "outro_ministerio" && typeof a.ministerio === "string" && typeof a.evento === "string" && typeof a.horario === "string") {
      alertas.push({ tipo: "outro_ministerio", ministerio: a.ministerio, evento: a.evento, horario: a.horario });
    } else if (a.tipo === "sem_aptidao" && typeof a.funcao === "string") {
      alertas.push({ tipo: "sem_aptidao", funcao: a.funcao });
    } else if (a.tipo === "sem_disponibilidade" && (a.resposta === "indisponivel" || a.resposta === "sem_resposta")) {
      alertas.push({ tipo: "sem_disponibilidade", resposta: a.resposta });
    } else if (
      a.tipo === "limite_regra" && typeof a.regra === "string" && /^[a-z][a-z0-9_]{1,59}$/.test(a.regra)
      && typeof a.pessoaId === "string" && typeof a.pessoa === "string"
    ) {
      alertas.push({
        tipo: "limite_regra", regra: a.regra, pessoaId: a.pessoaId, pessoa: a.pessoa,
        ...(typeof a.funcao === "string" ? { funcao: a.funcao } : {}),
        ...(typeof a.maximo === "number" ? { maximo: a.maximo } : {}),
        ...(typeof a.limite === "number" ? { limite: a.limite } : {}),
      });
    }
  }
  return alertas;
}
