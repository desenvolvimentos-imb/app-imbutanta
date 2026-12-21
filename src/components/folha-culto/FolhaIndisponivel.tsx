import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";

export function FolhaIndisponivel() {
  return (
    <section aria-label="Folha do culto indisponível">
      <EstadoVazio
        icone="calendario"
        nivelDoTitulo="h1"
        titulo="Folha do culto indisponível"
        texto="Esta folha aparece só para quem está escalado neste culto e para a administração. Se você acha que deveria vê-la, fale com o líder do seu ministério."
        acao={
          <Link href="/minhas-escalas" className={classesBotao("primario")}>
            Voltar para Minhas escalas
          </Link>
        }
      />
    </section>
  );
}
