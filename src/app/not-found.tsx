import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";

// Endereço que não existe, fora da área logada com o casco: em português e com um caminho de volta (o padrão do Next é em inglês).
export default function PaginaNaoEncontrada() {
  return (
    <main className="px-4 py-10">
      <EstadoVazio
        icone="ajuda"
        nivelDoTitulo="h1"
        titulo="Esta página não foi encontrada"
        texto="O endereço pode estar errado, ou o conteúdo pode ter sido retirado."
        acao={
          <Link href="/" className={classesBotao("primario")}>
            Ir para o início
          </Link>
        }
      />
    </main>
  );
}
