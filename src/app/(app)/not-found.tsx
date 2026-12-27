import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";

// Conteúdo que não existe ou que a pessoa não pode ver: a mesma tela para os dois casos, para não revelar se ele existe.
export default function ConteudoNaoEncontrado() {
  return (
    <EstadoVazio
      icone="ajuda"
      nivelDoTitulo="h1"
      titulo="Esta página não foi encontrada"
      texto="O endereço pode estar errado, ou o conteúdo pode ter sido retirado."
      acao={
        <Link href="/inicio" className={classesBotao("primario")}>
          Ir para o início
        </Link>
      }
    />
  );
}
