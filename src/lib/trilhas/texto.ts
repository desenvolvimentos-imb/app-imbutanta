// Textos do progresso na trilha (feature 019, RF-013, RF-017, RF-019): a MESMA frase em todas as telas, e o equivalente para leitor de tela.
// Pura (sem tela, sem banco). Tom acolhedor: trilha não é nota, certificado nem ranking. Nunca "0 de 0".

export type SituacaoTrilha = "sem_passos" | "nenhum_concluido" | "em_andamento" | "concluida";

export type TextoTrilha = {
  situacao: SituacaoTrilha;
  /** "3 de 6 passos concluídos" ou "Sem passos disponíveis no momento" (nunca "0 de 0"). */
  resumo: string;
  /** "6 passos disponíveis": deixa claro que passos indisponíveis não contam. */
  passos: string;
  /** Frase completa para leitor de tela (a barra tem o mesmo valor em `aria-valuetext`). */
  leitorDeTela: string;
  /** "Trilha concluída" só quando todos os passos disponíveis estão concluídos; vazio nos demais casos. */
  titulo: string;
  /** Mensagem acolhedora (início, fim ou trilha sem passos). */
  acolhimento: string;
  /** 0 a 100, só para a largura da barra; o número e o texto sempre aparecem (nunca só cor). */
  percentual: number;
};

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

export function textoTrilha({ disponiveis, concluidos }: { disponiveis: number; concluidos: number }): TextoTrilha {
  if (disponiveis <= 0) {
    return {
      situacao: "sem_passos",
      resumo: "Sem passos disponíveis no momento",
      passos: "Sem passos disponíveis",
      leitorDeTela: "Esta trilha está sem passos disponíveis no momento.",
      titulo: "",
      acolhimento: "Os estudos desta trilha não estão disponíveis agora. Volte mais tarde.",
      percentual: 0,
    };
  }
  const feitos = Math.min(Math.max(concluidos, 0), disponiveis);
  const situacao: SituacaoTrilha = feitos === 0 ? "nenhum_concluido" : feitos === disponiveis ? "concluida" : "em_andamento";
  return {
    situacao,
    resumo: `${feitos} de ${disponiveis} ${plural(disponiveis, "passo concluído", "passos concluídos")}`,
    passos: `${disponiveis} ${plural(disponiveis, "passo disponível", "passos disponíveis")}`,
    leitorDeTela: `${feitos} ${plural(feitos, "passo concluído", "passos concluídos")} de ${disponiveis} ${plural(disponiveis, "disponível", "disponíveis")} nesta trilha.`,
    titulo: situacao === "concluida" ? "Trilha concluída" : "",
    acolhimento:
      situacao === "concluida"
        ? "Você chegou ao fim desta trilha. Que bom caminhar com você! Os estudos continuam aqui para quando quiser rever."
        : situacao === "nenhum_concluido"
          ? "A ordem é uma sugestão: você pode começar por onde preferir, no seu ritmo."
          : "",
    percentual: Math.round((100 * feitos) / disponiveis),
  };
}

/** O primeiro passo ainda não concluído (para o botão "Continuar"); `null` se não há passos ou todos estão concluídos. */
export function primeiroPassoPendente<T extends { concluido_em: string | null }>(passos: readonly T[]): T | null {
  return passos.find((p) => p.concluido_em === null) ?? null;
}
