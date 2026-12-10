import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";

// Aviso que não existe, é de outra pessoa ou já não está visível (conteúdo retirado, saída do ministério): a mesma tela para todos os casos,
// para não revelar se o aviso existe.
export default function AvisoNaoDisponivel() {
  return (
    <EstadoVazio
      icone="sino"
      nivelDoTitulo="h1"
      titulo="Aviso não disponível"
      texto="Este aviso não está mais disponível. O conteúdo pode ter sido retirado."
      acao={
        <Link href="/avisos" className={classesBotao("primario")}>
          Voltar para os avisos
        </Link>
      }
    />
  );
}
