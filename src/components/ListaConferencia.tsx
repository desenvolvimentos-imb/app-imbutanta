// Conferência do mês em três listas: regras obrigatórias descumpridas, preferências flexibilizadas e
// vagas em aberto (informativa, não muda a situação). O rótulo "Exceção feita pelo líder" é distinto do
// cadastro de "exceção de acúmulo".
import { SeloSituacaoMes } from "@/components/SeloSituacaoMes";
import type { Conferencia } from "@/lib/louvor/conferencia";
import { textoDaVagaEmAberto } from "@/lib/louvor/conferencia";

export function ListaConferencia({ conferencia, rotuloDoMes }: { conferencia: Conferencia; rotuloDoMes: string }) {
  const { situacao, violacoes, flexibilizacoes, vagasEmAberto } = conferencia;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <SeloSituacaoMes situacao={situacao} />
        <p className="text-base text-slate-800">
          {situacao === "sem_pendencias"
            ? `Nenhuma regra obrigatória descumprida em ${rotuloDoMes}.`
            : situacao === "com_excecoes_do_lider"
              ? "Há ultrapassagens de limite que você aceitou ao ser avisado."
              : "Há regras obrigatórias descumpridas nas escalas atuais."}
        </p>
      </div>

      <section aria-labelledby="titulo-violacoes" className="flex flex-col gap-2">
        <h2 id="titulo-violacoes" className="text-xl font-semibold">Regras obrigatórias descumpridas</h2>
        {violacoes.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-3 text-base">Nenhuma.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {violacoes.map((v, i) => (
              <li key={i} className={`rounded-lg border p-3 text-base ${v.excecaoDoLider ? "border-amber-800 bg-amber-50 text-amber-950" : "border-red-800 bg-red-50 text-red-950"}`}>
                <span aria-hidden="true" className="font-bold">{v.excecaoDoLider ? "! " : "✕ "}</span>
                {v.texto}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-flexibilizadas" className="flex flex-col gap-2">
        <h2 id="titulo-flexibilizadas" className="text-xl font-semibold">Preferências flexibilizadas</h2>
        {flexibilizacoes.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-3 text-base">Nenhuma.</p>
        ) : (
          <ul className="flex list-disc flex-col gap-1 pl-6 text-base">
            {flexibilizacoes.map((f, i) => <li key={i}>{f.texto}</li>)}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-abertas" className="flex flex-col gap-2">
        <h2 id="titulo-abertas" className="text-xl font-semibold">Vagas em aberto (informativo)</h2>
        {vagasEmAberto.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-3 text-base">Nenhuma vaga em aberto.</p>
        ) : (
          <ul className="flex list-disc flex-col gap-1 pl-6 text-base">
            {vagasEmAberto.map((v, i) => <li key={i}>{textoDaVagaEmAberto(v)}</li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
