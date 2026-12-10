// A MESMA tela para quiz que não existe, está em rascunho ou que a pessoa não pode ver: nada além disso é revelado.
// Por isso este texto e esta estrutura não variam conforme o caso.
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function QuizIndisponivel() {
  return (
    <BlocoNaoDisponivel
      titulo="Quiz não disponível"
      texto="Quiz não disponível. Ele pode ter sido retirado ou você pode não ter acesso."
      href="/estudos"
      rotuloLink="Ver todos os estudos"
    />
  );
}
