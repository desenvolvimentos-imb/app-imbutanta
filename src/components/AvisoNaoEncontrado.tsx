// A MESMA tela para um aviso que não existe e para um que a pessoa não pode ler: nada além disso
// é revelado (RF-039). Por isso este texto não pode variar conforme o caso.
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function AvisoNaoEncontrado() {
  return (
    <BlocoNaoDisponivel
      titulo="Aviso não encontrado"
      texto="Este aviso não existe ou não está mais disponível."
      href="/avisos"
      rotuloLink="Ver todos os avisos"
    />
  );
}
