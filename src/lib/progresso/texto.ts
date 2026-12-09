// Textos do resumo de progresso (feature 017, RF-009, RF-012, RF-013): a MESMA frase em todas as telas, e o equivalente para leitor de tela.
// Pura (sem tela, sem banco), para ser testada sem navegador. Tom acolhedor: progresso não é nota, ranking nem cobrança.

export type SituacaoProgresso = "sem_estudos" | "nenhum_concluido" | "em_andamento" | "tudo_concluido";

export type TextoProgresso = {
  situacao: SituacaoProgresso;
  /** "5 de 12 concluídos" (nunca "0 de 0"). */
  resumo: string;
  /** Frase completa para leitor de tela (a barra tem o mesmo valor em `aria-valuetext`). */
  leitorDeTela: string;
  /** Explica que o total muda quando entram estudos novos. */
  nota: string;
  /** Mensagem acolhedora quando não há o que mostrar ou nada foi concluído; vazia nos demais casos. */
  acolhimento: string;
  /** 0 a 100, só para a largura da barra; o número e o texto sempre aparecem (nunca só cor). */
  percentual: number;
};

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

export function textoProgresso({ total, concluidos }: { total: number; concluidos: number }): TextoProgresso {
  if (total <= 0) {
    return {
      situacao: "sem_estudos",
      resumo: "Ainda não há estudos disponíveis",
      leitorDeTela: "Ainda não há estudos disponíveis para você.",
      nota: "Quando novos estudos forem publicados, o seu progresso aparece aqui.",
      acolhimento: "",
      percentual: 0,
    };
  }
  const feitos = Math.min(Math.max(concluidos, 0), total);
  const situacao: SituacaoProgresso = feitos === 0 ? "nenhum_concluido" : feitos === total ? "tudo_concluido" : "em_andamento";
  return {
    situacao,
    resumo: `${feitos} de ${total} ${plural(total, "concluído", "concluídos")}`,
    leitorDeTela: `${feitos} ${plural(feitos, "estudo concluído", "estudos concluídos")} de ${total} ${plural(total, "disponível", "disponíveis")} agora.`,
    nota: `${total} ${plural(total, "estudo disponível", "estudos disponíveis")} agora. O percentual pode diminuir quando entram estudos novos.`,
    acolhimento:
      situacao === "nenhum_concluido"
        ? "Você ainda não concluiu nenhum estudo. Sem pressa: marque cada um quando terminar de ler."
        : situacao === "tudo_concluido"
          ? "Você concluiu todos os estudos disponíveis agora. Que bom!"
          : "",
    percentual: Math.round((100 * feitos) / total),
  };
}
