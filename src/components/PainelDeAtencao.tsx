// Painel de atenção da tela inicial: só o que espera ação da pessoa, cada linha levando direto à tela da ação. As linhas
// vêm de `linhasDoPainel` (fonte única, src/lib/navegacao). Sem pendências, uma mensagem curta; se não foi possível ler as
// contagens, um aviso curto, sem erro técnico.
import Link from "next/link";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { linhasDoPainel } from "@/lib/navegacao/painel";

export function PainelDeAtencao({ pendencias, contexto }: { pendencias: Pendencias | null; contexto: Contexto }) {
  const painel = linhasDoPainel(pendencias, contexto);
  return (
    <section aria-labelledby="titulo-atencao" className="flex flex-col gap-3">
      <h2 id="titulo-atencao" className="text-lg font-semibold">
        Esperando por você
      </h2>
      {painel.estado === "linhas" ? (
        <ul className="flex flex-col gap-2">
          {painel.linhas.map((l) => (
            <li key={l.chave}>
              <Link
                href={l.href}
                className="flex min-h-14 items-center justify-between gap-3 rounded-lg border-2 border-blue-900 px-4 py-2 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
              >
                {l.texto}
                <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">
          {painel.mensagem}
        </p>
      )}
    </section>
  );
}
