// Cabeçalho da página pública de informativos: o nome da igreja e, à direita, "Entrar" (visitante) ou "Ir para o
// app" (quem já está logado). SÓ o botão muda: quem está logado continua vendo a página como visitante (RF-009).
// A faixa (cor da logo) e a largura vêm do padrão PaginaPublica.
import Link from "next/link";
import { LogoIgreja } from "@/components/base/LogoIgreja";
import { estaLogado } from "@/lib/auth/sessao";

export async function CabecalhoPublico() {
  const logado = await estaLogado();
  return (
    <>
      <Link
        href="/informativos-publicos"
        className="flex min-h-12 items-center gap-2.5 rounded-md font-titulo text-base font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
      >
        <LogoIgreja tamanho={36} comNomeAoLado />
        Igreja Metodista no Butantã
      </Link>
      <Link
        href={logado ? "/" : "/entrar"}
        className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-controle border border-borda bg-superficie px-4 text-base font-bold text-marca hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
      >
        {logado ? "Ir para o app" : "Entrar"}
      </Link>
    </>
  );
}
