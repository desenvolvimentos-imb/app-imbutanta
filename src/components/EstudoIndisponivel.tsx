// A MESMA tela para um estudo que não existe e para um que a pessoa não pode ler: nada além disso é revelado
// (RF-008). Por isso este texto não pode variar conforme o caso.
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function EstudoIndisponivel() {
  return (
    <BlocoNaoDisponivel
      titulo="Estudo não disponível"
      texto="Estudo não disponível. Ele pode ter sido retirado ou você pode não ter acesso."
      href="/estudos"
      rotuloLink="Ver todos os estudos"
    />
  );
}
