// A MESMA tela para qualquer aviso que não esteja público: nunca existiu, é rascunho, de ministério, não
// marcado como público, arquivado, vencido ou excluído. Nada além disso é revelado (RF-013), por isso este
// texto NÃO pode variar conforme o caso.
import { BlocoNaoDisponivel } from "@/components/BlocoNaoDisponivel";

export function AvisoIndisponivel() {
  return (
    <BlocoNaoDisponivel
      titulo="Aviso não disponível"
      texto="Este aviso não está disponível no momento."
      href="/avisos-publicos"
      rotuloLink="Ver avisos públicos"
    />
  );
}
