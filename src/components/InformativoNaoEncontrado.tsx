// A MESMA tela para um informativo que não existe e para um que a pessoa não pode ler: nada além disso
// é revelado (RF-039). Por isso este texto não pode variar conforme o caso.
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function InformativoNaoEncontrado() {
  return (
    <BlocoNaoDisponivel
      titulo="Informativo não encontrado"
      texto="Este informativo não existe ou não está mais disponível."
      href="/informativos"
      rotuloLink="Ver todos os informativos"
    />
  );
}
