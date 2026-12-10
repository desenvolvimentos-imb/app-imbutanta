// As diferenças entre dois conjuntos de regras, em texto legível (006): criadas, alteradas, ativadas,
// desativadas e inalteradas, cada mudança descrita por extenso, com a explicação de consequência quando
// uma regra obrigatória é desativada ou afrouxada. Usada no histórico, na publicação e na importação.
import { Icone, type NomeDoIcone } from "@/components/base/Icone";
import { MensagemInfo } from "@/components/MensagemErro";
import type { DiferencaDeRegra, SituacaoDaRegra } from "@/lib/louvor/diferencas";

const GRUPOS: { situacao: SituacaoDaRegra; titulo: string; icone: NomeDoIcone }[] = [
  { situacao: "criada", titulo: "Regras criadas", icone: "mais" },
  { situacao: "alterada", titulo: "Regras alteradas", icone: "editar" },
  { situacao: "ativada", titulo: "Regras ativadas", icone: "tocar" },
  { situacao: "desativada", titulo: "Regras desativadas", icone: "pausa" },
];

function Item({ d }: { d: DiferencaDeRegra }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-cartao border border-borda bg-superficie p-4">
      <p className="text-base font-bold text-tinta">{d.titulo}</p>
      {d.mudancas.length > 0 && (
        <ul className="flex list-disc flex-col gap-0.5 pl-5 text-base text-tinta">
          {d.mudancas.map((m, i) => <li key={`${i}-${m}`}>{m}</li>)}
        </ul>
      )}
      {d.consequencia && (
        <p className="flex items-start gap-2 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-sm text-atencao-texto">
          <Icone nome="alerta" tamanho={20} className="mt-px" />
          <span><strong>Consequência:</strong> {d.consequencia}</span>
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
      {mudou === 0 && <MensagemInfo texto={vazio} />}
      {GRUPOS.map(({ situacao, titulo, icone }) => {
        const doGrupo = diferencas.filter((d) => d.situacao === situacao);
        if (doGrupo.length === 0) return null;
        return (
          <section key={situacao} aria-label={titulo} className="flex flex-col gap-2">
            <h3 className="flex items-center gap-2 font-titulo text-lg font-extrabold text-tinta">
              <Icone nome={icone} tamanho={20} className="text-marca" />
              {titulo} ({doGrupo.length})
            </h3>
            <ul className="flex flex-col gap-2">{doGrupo.map((d) => <Item key={d.codigo} d={d} />)}</ul>
          </section>
        );
      })}
      {inalteradas.length > 0 && (
        <details className="group rounded-cartao border border-borda bg-superficie px-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-bold text-tinta [&::-webkit-details-marker]:hidden">
            <Icone nome="seta" tamanho={20} className="text-tinta-suave transition-transform group-open:rotate-90" />
            Regras inalteradas ({inalteradas.length})
          </summary>
          <ul className="flex list-disc flex-col gap-1 pb-4 pl-5 text-base text-tinta">{inalteradas.map((d) => <li key={d.codigo}>{d.titulo}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
