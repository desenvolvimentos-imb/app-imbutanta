// A MESMA tela para uma trilha que não existe e para uma que a pessoa não pode ler: nada além disso é revelado (feature 019, RF-021).
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function TrilhaIndisponivel() {
  return (
    <BlocoNaoDisponivel
      titulo="Trilha não disponível"
      texto="Trilha não disponível. Ela pode ter sido retirada ou você pode não ter acesso."
      href="/estudos/trilhas"
      rotuloLink="Ver as trilhas"
    />
  );
}
