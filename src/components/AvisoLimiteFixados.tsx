// Aviso de que o escopo já tem 3 informativos fixados (RF-013): lista os 3, cada um com link para editar,
// para a pessoa desafixar um deles. Nada foi salvo (ou o informativo ficou como rascunho).
import Link from "next/link";
import type { FixadoDoEscopo } from "@/lib/informativos/estado";

export function AvisoLimiteFixados({ fixados }: { fixados: FixadoDoEscopo[] }) {
  return (
    <section role="alert" aria-labelledby="titulo-limite-fixados" className="flex flex-col gap-2 rounded-lg border border-red-800 bg-red-50 p-3">
      <h2 id="titulo-limite-fixados" className="text-base font-semibold text-red-950">
        Já há 3 informativos fixados neste escopo
      </h2>
      <p className="text-base text-red-950">Desafixe um deles para fixar este:</p>
      <ul className="flex flex-col gap-1">
        {fixados.map((f) => (
          <li key={f.id}>
            <Link href={`/informativos/gerenciar/${f.id}`} className="break-words text-base font-semibold text-blue-900 underline">
              Editar “{f.titulo}”
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
