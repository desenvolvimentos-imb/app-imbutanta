// Resultado do TESTE DE REGRAS (006, RF-018 e RF-019): resumo das diferenças, vagas e participações
// destacadas por ícone + texto (nunca só cor) e, lado a lado (empilhado no celular), o resultado com as
// regras vigentes e com as regras em edição, cada um com suas limitações e seu relatório recolhíveis.
import { classesCartao } from "@/components/base/Cartao";
import { Icone, type NomeDoIcone } from "@/components/base/Icone";
import { MensagemInfo } from "@/components/MensagemErro";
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

const RESUMO_DETALHE = "flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-bold text-tinta [&::-webkit-details-marker]:hidden";
const DETALHE = "group rounded-controle border border-borda bg-fundo px-3";

/** Uma linha da lista de diferenças: ícone desenhado (decoração) e o texto. */
function Linha({ icone, children }: { icone: NomeDoIcone; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <Icone nome={icone} tamanho={20} className="mt-0.5 text-marca" />
      <span>{children}</span>
    </li>
  );
}

function Lado({ titulo, lado }: { titulo: string; lado: LadoDoTesteParaTela }) {
  return (
    <section aria-label={titulo} className={`${classesCartao("padrao")} flex min-w-0 flex-col gap-3`}>
      <h3 className="font-titulo text-lg font-extrabold text-tinta">{titulo}</h3>
      {lado.escalas.map((e) => (
        <div key={e.data} className="flex flex-col gap-1">
          <p className="text-base font-bold text-tinta">{dataCompleta(e.data)}</p>
          <ul className="flex flex-col divide-y divide-linha-suave text-base">
            {e.vagas.map((v) => (
              <li key={v.rotulo} className="flex justify-between gap-2 py-1.5 first:pt-0 last:pb-0">
                <span className="text-tinta">{v.rotulo}</span>
                <span className={v.nome ? "text-right text-tinta" : "text-right text-tinta-suave"}>{v.nome ?? "— (em aberto)"}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <details className={DETALHE}>
        <summary className={RESUMO_DETALHE}>
          <Icone nome="seta" tamanho={20} className="text-tinta-suave transition-transform group-open:rotate-90" />
          Limitações ({lado.limitacoes.length})
        </summary>
        {lado.limitacoes.length === 0 ? <p className="pb-3 text-base text-tinta">Nenhuma limitação.</p> : (
          <ul className="flex list-disc flex-col gap-1 pb-3 pl-5 text-base text-tinta">
            {lado.limitacoes.map((l, i) => <li key={i}>{dataCompleta(l.data)}{l.vaga ? `, ${l.vaga}` : ""}: {l.motivo}</li>)}
          </ul>
        )}
      </details>
      <details className={DETALHE}>
        <summary className={RESUMO_DETALHE}>
          <Icone nome="seta" tamanho={20} className="text-tinta-suave transition-transform group-open:rotate-90" />
          Relatório de participações ({lado.relatorio.length} pessoas)
        </summary>
        <ul className="flex flex-col gap-2 pb-3 text-base text-tinta">
          {lado.relatorio.map((l) => (
            <li key={l.nome} className="flex flex-col">
              <span><strong>{l.nome}</strong>: {plural(l.participacoes, "participação", "participações")}</span>
              {l.observacoes && <span className="whitespace-pre-line text-sm text-tinta-suave">{l.observacoes}</span>}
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
      <MensagemInfo texto="Este teste não criou escalas nem mudou nada. O resultado some quando você sai desta tela." />

      <section aria-labelledby="titulo-resumo" className="flex flex-col gap-3 rounded-cartao border-2 border-marca bg-superficie p-4">
        <h2 id="titulo-resumo" className="text-xl">Diferenças</h2>
        {d.semDiferencas ? (
          <p className="flex items-start gap-2 text-base font-bold text-sucesso-texto">
            <Icone nome="confirmar" tamanho={20} className="mt-0.5" />
            <span>Sem diferenças: com as regras em edição, o resultado é igual ao das regras vigentes.</span>
          </p>
        ) : (
          <>
            <p className="text-base font-bold text-tinta">{resumoDasDiferencas(d)}</p>
            {d.vagasPassaramAPreencher.length > 0 && (
              <ul className="flex flex-col gap-1 text-base text-tinta">
                {d.vagasPassaramAPreencher.map((v) => <Linha key={`p${v.data}${v.vaga}`} icone="mais">{dataCompleta(v.data)}, {v.vaga}: passou a ser preenchida</Linha>)}
              </ul>
            )}
            {d.vagasPassaramAFicarEmAberto.length > 0 && (
              <ul className="flex flex-col gap-1 text-base text-tinta">
                {d.vagasPassaramAFicarEmAberto.map((v) => <Linha key={`a${v.data}${v.vaga}`} icone="menos">{dataCompleta(v.data)}, {v.vaga}: passou a ficar em aberto</Linha>)}
              </ul>
            )}
            {d.vagasComOutraPessoa.length > 0 && (
              <ul className="flex flex-col gap-1 text-base text-tinta">
                {d.vagasComOutraPessoa.map((v) => <Linha key={`o${v.data}${v.vaga}`} icone="trocar">{dataCompleta(v.data)}, {v.vaga}: de {v.antes} para {v.depois}</Linha>)}
              </ul>
            )}
            {d.participacoes.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="font-titulo text-lg font-extrabold text-tinta">Participações que mudaram</h3>
                <ul className="flex flex-col gap-1 text-base text-tinta">
                  {d.participacoes.map((p) => <li key={p.nome}>{p.nome}: de {p.antes} para {p.depois}</li>)}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Lado titulo={`Regras vigentes (versão ${teste.versaoVigente})`} lado={teste.vigente} />
        <Lado titulo="Regras em edição" lado={teste.edicao} />
      </div>
    </div>
  );
}
