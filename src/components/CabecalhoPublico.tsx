// Cabeçalho da página pública de informativos: o nome da igreja e, à direita, "Entrar" (visitante) ou "Ir para o
// app" (quem já está logado). SÓ o botão muda: quem está logado continua vendo a página como visitante (RF-009).
import Link from "next/link";
import { estaLogado } from "@/lib/auth/sessao";

export async function CabecalhoPublico() {
  const logado = await estaLogado();
  return (
    <header className="border-b border-slate-300 bg-blue-900 px-4 py-3 text-white">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <Link
          href="/informativos-publicos"
          className="min-h-12 content-center text-lg font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-white"
        >
          Igreja Metodista no Butantã
        </Link>
        <Link
          href={logado ? "/" : "/entrar"}
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-white px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-white"
        >
          {logado ? "Ir para o app" : "Entrar"}
        </Link>
      </div>
    </header>
  );
}
