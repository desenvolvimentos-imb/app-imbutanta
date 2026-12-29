// As regras em frases, só para ler (histórico): as mesmas linhas dos Ajustes e o que sempre vale.
import { linhasDeAjuste, oQueSempreVale } from "@/lib/louvor/ajustes";
import type { RegraDoConjunto } from "@/lib/louvor/tipos";

export function ResumoDasRegras({ regras }: { regras: RegraDoConjunto[] }) {
  return (
    <>
      <dl className="flex flex-col divide-y divide-linha-suave text-base">
        {linhasDeAjuste(regras).map((l) => (
          <div key={l.codigo} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
            <dt>{l.titulo}</dt>
            <dd className="font-bold">{l.valor}</dd>
          </div>
        ))}
      </dl>
      <OQueSempreVale regras={regras} />
    </>
  );
}

export function OQueSempreVale({ regras }: { regras: RegraDoConjunto[] }) {
  return (
    <details>
      <summary className="min-h-11 cursor-pointer text-base font-bold leading-11 text-marca focus-visible:outline-3 focus-visible:outline-marca">O que sempre vale</summary>
      <ul className="flex list-disc flex-col gap-1.5 pb-1 pl-5 text-base">{oQueSempreVale(regras).map((f) => <li key={f}>{f}</li>)}</ul>
    </details>
  );
}
