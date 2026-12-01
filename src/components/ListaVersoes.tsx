// Versões publicadas das regras, da mais recente para a mais antiga (006, RF-023): número, data, quem
// publicou e a nota; a vigente vem marcada. Cada uma leva à tela que mostra o que mudou.
import Link from "next/link";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import type { ResumoDeVersao } from "@/lib/louvor/dados";

export function ListaVersoes({ versoes, base }: { versoes: ResumoDeVersao[]; base: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {versoes.map((v, i) => (
        <li key={v.numero}>
          <Link href={`${base}/historico/${v.numero}`}
                className="flex flex-col gap-1 rounded-lg border border-slate-400 p-4 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold">Versão {v.numero}</p>
              {i === 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-green-900 bg-green-50 px-2 py-0.5 text-sm font-semibold text-green-950">
                  <span aria-hidden="true">✓</span> Vigente
                </span>
              )}
            </div>
            <p className="text-base text-slate-800">
              Publicada em {dataHoraBrasileira(v.publicadaEm)}{v.publicadaPorNome ? ` por ${v.publicadaPorNome}` : ""}
            </p>
            {v.nota && <p className="text-base">Nota: {v.nota}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
