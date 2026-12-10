// A MESMA tela para qualquer informativo que não esteja público: nunca existiu, é rascunho, de ministério, não
// marcado como público, arquivado, vencido ou excluído. Nada além disso é revelado (RF-013), por isso este
// texto NÃO pode variar conforme o caso.
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function InformativoIndisponivel() {
  return (
    <BlocoNaoDisponivel
      titulo="Informativo não disponível"
      texto="Este informativo não está disponível no momento."
      href="/informativos-publicos"
      rotuloLink="Ver informativos públicos"
    />
  );
}
