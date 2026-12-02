// As diferenças entre dois conjuntos de regras, em texto legível (006): criadas, alteradas, ativadas,
// desativadas e inalteradas, cada mudança descrita por extenso, com a explicação de consequência quando
// uma regra obrigatória é desativada ou afrouxada. Usada no histórico, na publicação e na importação.
import type { DiferencaDeRegra, SituacaoDaRegra } from "@/lib/louvor/diferencas";

const GRUPOS: { situacao: SituacaoDaRegra; titulo: string; icone: string }[] = [
  { situacao: "criada", titulo: "Regras criadas", icone: "＋" },
  { situacao: "alterada", titulo: "Regras alteradas", icone: "✎" },
  { situacao: "ativada", titulo: "Regras ativadas", icone: "▶" },
  { situacao: "desativada", titulo: "Regras desativadas", icone: "⏸" },
];

function Item({ d }: { d: DiferencaDeRegra }) {
  return (
    <li className="flex flex-col gap-1 rounded-lg border border-slate-400 p-3">
      <p className="text-base font-semibold">{d.titulo}</p>
      {d.mudancas.length > 0 && (
        <ul className="flex list-disc flex-col gap-0.5 pl-5 text-base">
          {d.mudancas.map((m, i) => <li key={`${i}-${m}`}>{m}</li>)}
        </ul>
      )}
      {d.consequencia && (
        <p className="rounded border border-amber-800 bg-amber-50 p-2 text-sm text-amber-950">
          <span aria-hidden="true">⚠ </span><strong>Consequência:</strong> {d.consequencia}
        </p>
      )}
    </li>
  );
}

export function ListaDiferencas({ diferencas, vazio = "Nenhuma regra mudou." }: { diferencas: DiferencaDeRegra[]; vazio?: string }) {
  const inalteradas = diferencas.filter((d) => d.situacao === "inalterada");
  const mudou = diferencas.length - inalteradas.length;
  return (
    <div className="flex flex-col gap-4">
      {mudou === 0 && <p role="status" className="rounded-lg bg-slate-100 p-3 text-base">{vazio}</p>}
      {GRUPOS.map(({ situacao, titulo, icone }) => {
        const doGrupo = diferencas.filter((d) => d.situacao === situacao);
        if (doGrupo.length === 0) return null;
        return (
          <section key={situacao} aria-label={titulo} className="flex flex-col gap-2">
            <h3 className="text-lg font-semibold"><span aria-hidden="true">{icone} </span>{titulo} ({doGrupo.length})</h3>
            <ul className="flex flex-col gap-2">{doGrupo.map((d) => <Item key={d.codigo} d={d} />)}</ul>
          </section>
        );
      })}
      {inalteradas.length > 0 && (
        <details className="rounded-lg border border-slate-400 p-3">
          <summary className="min-h-11 cursor-pointer text-base font-medium">Regras inalteradas ({inalteradas.length})</summary>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-base">{inalteradas.map((d) => <li key={d.codigo}>{d.titulo}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
