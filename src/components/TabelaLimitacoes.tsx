// Limitações da última geração, agrupadas por data: a vaga ou regra e o motivo concreto. "Decisão do
// líder" (Áudio sem ninguém) fica em destaque, com ícone e texto (nunca só cor).
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { LimitacaoGravada } from "@/lib/louvor/dados";

export function TabelaLimitacoes({ limitacoes }: { limitacoes: LimitacaoGravada[] }) {
  if (limitacoes.length === 0) {
    return <p role="status" className="rounded-lg bg-slate-100 p-4 text-lg">Nenhuma limitação: todas as vagas principais foram preenchidas.</p>;
  }
  const porData = new Map<string, LimitacaoGravada[]>();
  for (const l of limitacoes) porData.set(l.data, [...(porData.get(l.data) ?? []), l]);

  return (
    <div className="flex flex-col gap-4">
      {[...porData.entries()].map(([data, itens]) => (
        <section key={data} aria-labelledby={`limitacoes-${data}`} className="flex flex-col gap-2 rounded-lg border border-slate-400 p-4">
          <h2 id={`limitacoes-${data}`} className="text-lg font-semibold">{formatarDataConsulta(data)}</h2>
          <ul className="flex flex-col gap-2">
            {itens.map((l, i) => (
              <li key={i} className={`rounded-lg p-3 text-base ${l.gravidade === "decisao_do_lider" ? "border border-red-800 bg-red-50 text-red-950" : "bg-slate-100"}`}>
                {l.gravidade === "decisao_do_lider" && <span className="font-bold">⚠ Decisão do líder: </span>}
                <strong>{l.vaga ?? "Regra"}:</strong> {l.motivo}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
