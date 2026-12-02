// Resultado do TESTE DE REGRAS (006, RF-018 e RF-019): resumo das diferenças, vagas e participações
// destacadas por ícone + texto (nunca só cor) e, lado a lado (empilhado no celular), o resultado com as
// regras vigentes e com as regras em edição, cada um com suas limitações e seu relatório recolhíveis.
import { dataCompleta } from "@/lib/louvor/mes";
import type { LadoDoTesteParaTela, TesteParaTela } from "@/lib/louvor/estado";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "2 vagas passaram a ser preenchidas, 1 vaga passou a ficar em aberto e 3 pessoas mudaram de participações." */
function resumoDasDiferencas(d: TesteParaTela["diferencas"]): string {
  const partes = [
    d.vagasPassaramAPreencher.length > 0 && plural(d.vagasPassaramAPreencher.length, "vaga passou a ser preenchida", "vagas passaram a ser preenchidas"),
    d.vagasPassaramAFicarEmAberto.length > 0 && plural(d.vagasPassaramAFicarEmAberto.length, "vaga passou a ficar em aberto", "vagas passaram a ficar em aberto"),
    d.vagasComOutraPessoa.length > 0 && plural(d.vagasComOutraPessoa.length, "vaga mudou de pessoa", "vagas mudaram de pessoa"),
    d.participacoes.length > 0 && plural(d.participacoes.length, "pessoa mudou de participações", "pessoas mudaram de participações"),
    d.limitacoesNovas.length > 0 && plural(d.limitacoesNovas.length, "limitação nova", "limitações novas"),
    d.limitacoesResolvidas.length > 0 && plural(d.limitacoesResolvidas.length, "limitação resolvida", "limitações resolvidas"),
  ].filter((x): x is string => x !== false);
  return `${partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}` : partes[0] ?? "Sem mudanças nas vagas"}.`;
}

function Lado({ titulo, lado }: { titulo: string; lado: LadoDoTesteParaTela }) {
  return (
    <section aria-label={titulo} className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate-500 p-3">
      <h3 className="text-lg font-semibold">{titulo}</h3>
      {lado.escalas.map((e) => (
        <div key={e.data} className="flex flex-col gap-1">
          <p className="text-base font-semibold">{dataCompleta(e.data)}</p>
          <ul className="flex flex-col gap-0.5 text-base">
            {e.vagas.map((v) => (
              <li key={v.rotulo} className="flex justify-between gap-2">
                <span>{v.rotulo}</span>
                <span className={v.nome ? "" : "text-slate-700"}>{v.nome ?? "— (em aberto)"}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <details className="rounded border border-slate-400 p-2">
        <summary className="min-h-11 cursor-pointer text-base font-medium">Limitações ({lado.limitacoes.length})</summary>
        {lado.limitacoes.length === 0 ? <p className="text-base">Nenhuma limitação.</p> : (
          <ul className="flex list-disc flex-col gap-1 pl-5 text-base">
            {lado.limitacoes.map((l, i) => <li key={i}>{dataCompleta(l.data)}{l.vaga ? `, ${l.vaga}` : ""}: {l.motivo}</li>)}
          </ul>
        )}
      </details>
      <details className="rounded border border-slate-400 p-2">
        <summary className="min-h-11 cursor-pointer text-base font-medium">Relatório de participações ({lado.relatorio.length} pessoas)</summary>
        <ul className="flex flex-col gap-2 text-base">
          {lado.relatorio.map((l) => (
            <li key={l.nome} className="flex flex-col">
              <span><strong>{l.nome}</strong>: {plural(l.participacoes, "participação", "participações")}</span>
              {l.observacoes && <span className="whitespace-pre-line text-sm text-slate-800">{l.observacoes}</span>}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

export function ResultadoTesteRegras({ teste }: { teste: TesteParaTela }) {
  const d = teste.diferencas;
  return (
    <div className="flex flex-col gap-4" aria-live="polite">
      <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
        <span aria-hidden="true">ℹ </span>Este teste não criou escalas nem mudou nada. O resultado some quando você sai desta tela.
      </p>

      <section aria-labelledby="titulo-resumo" className="flex flex-col gap-2 rounded-lg border border-blue-900 bg-blue-50 p-3">
        <h2 id="titulo-resumo" className="text-xl font-semibold">Diferenças</h2>
        {d.semDiferencas ? (
          <p className="text-base font-medium"><span aria-hidden="true">✓ </span>Sem diferenças: com as regras em edição, o resultado é igual ao das regras vigentes.</p>
        ) : (
          <>
            <p className="text-base font-medium">{resumoDasDiferencas(d)}</p>
            {d.vagasPassaramAPreencher.length > 0 && (
              <ul className="flex flex-col gap-1 text-base">
                {d.vagasPassaramAPreencher.map((v) => <li key={`p${v.data}${v.vaga}`}><span aria-hidden="true">＋ </span>{dataCompleta(v.data)}, {v.vaga}: passou a ser preenchida</li>)}
              </ul>
            )}
            {d.vagasPassaramAFicarEmAberto.length > 0 && (
              <ul className="flex flex-col gap-1 text-base">
                {d.vagasPassaramAFicarEmAberto.map((v) => <li key={`a${v.data}${v.vaga}`}><span aria-hidden="true">－ </span>{dataCompleta(v.data)}, {v.vaga}: passou a ficar em aberto</li>)}
              </ul>
            )}
            {d.vagasComOutraPessoa.length > 0 && (
              <ul className="flex flex-col gap-1 text-base">
                {d.vagasComOutraPessoa.map((v) => <li key={`o${v.data}${v.vaga}`}><span aria-hidden="true">⇄ </span>{dataCompleta(v.data)}, {v.vaga}: de {v.antes} para {v.depois}</li>)}
              </ul>
            )}
            {d.participacoes.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold">Participações que mudaram</h3>
                <ul className="flex flex-col gap-1 text-base">
                  {d.participacoes.map((p) => <li key={p.nome}>{p.nome}: de {p.antes} para {p.depois}</li>)}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Lado titulo={`Regras vigentes (versão ${teste.versaoVigente})`} lado={teste.vigente} />
        <Lado titulo="Regras em edição" lado={teste.edicao} />
      </div>
    </div>
  );
}
