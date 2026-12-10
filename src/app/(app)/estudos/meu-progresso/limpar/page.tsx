import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar } from "@/components/Botao";
import { classesBotao } from "@/components/estilos-botao";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { limparProgresso } from "./acoes";

export const metadata: Metadata = { title: "Limpar meu progresso" };

// Confirmação (feature 017, RF-024): sem confirmar, nada é apagado. Funciona sem JavaScript (formulário com ação de servidor).
export default async function PaginaLimparProgresso() {
  await exigirAcesso("/estudos");
  return (
    <Pagina variante="estreita">
      <h1 className="text-[28px] leading-tight">Limpar meu progresso?</h1>
      <p className="text-base text-tinta">
        Isto apaga <strong>todas</strong> as suas marcas de estudos concluídos. Os estudos continuam disponíveis e você pode marcá-los de novo
        quando quiser. Não dá para desfazer.
      </p>
      <form action={limparProgresso} className="flex flex-col gap-3">
        <BarraDeAcao>
          <BotaoEnviar variante="perigo" tamanho="formulario" textoEnviando="Limpando...">
            Sim, limpar meu progresso
          </BotaoEnviar>
          <Link href="/estudos/meu-progresso" className={classesBotao("secundario", "formulario")}>
            Cancelar
          </Link>
        </BarraDeAcao>
      </form>
    </Pagina>
  );
}
