// Conferência do mês em três listas: regras obrigatórias descumpridas, preferências flexibilizadas e
// vagas em aberto (informativa, não muda a situação). O rótulo "Exceção feita pelo líder" é distinto do
// cadastro de "exceção de acúmulo". No computador (028) as três listas ficam numa moldura igual à dos envelopes de tabela; no celular, como sempre.
import { Icone } from "@/components/base/Icone";
import { MOLDURA_DO_ENVELOPE } from "@/components/padroes/EnvelopeDeTabela";
import { SeloSituacaoMes } from "@/components/SeloSituacaoMes";
import type { Conferencia } from "@/lib/louvor/conferencia";
import { textoDaVagaEmAberto } from "@/lib/louvor/conferencia";

// Vaga sem rótulo próprio: a frase do motor sai com "()" ou com um buraco. A correção é só na tela, porque o texto do motor é
// comparado com a fotografia da 005 (tests/unit/louvor/equivalencia.test.ts), que não se altera.
const semBuracos = (texto: string) => texto.replace(" ()", "").replace("ocupa  ", "ocupa uma vaga ");

export function ListaConferencia({ conferencia, rotuloDoMes }: { conferencia: Conferencia; rotuloDoMes: string }) {
  const { situacao, violacoes, flexibilizacoes, vagasEmAberto } = conferencia;
  return (
    <div className={`flex flex-col gap-5 ${MOLDURA_DO_ENVELOPE} md:p-5`}>
      <div className="flex flex-col gap-2">
        <SeloSituacaoMes situacao={situacao} />
        <p className="text-base text-tinta-suave">
          {situacao === "sem_pendencias"
            ? `Nenhuma regra obrigatória descumprida em ${rotuloDoMes}.`
            : situacao === "com_excecoes_do_lider"
              ? "Há ultrapassagens de limite que você aceitou ao ser avisado."
              : "Há regras obrigatórias descumpridas nas escalas atuais."}
        </p>
      </div>

      <section aria-labelledby="titulo-violacoes" className="flex flex-col gap-2">
        <h2 id="titulo-violacoes" className="font-titulo text-xl font-extrabold text-tinta">Regras obrigatórias descumpridas</h2>
        {violacoes.length === 0 ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhuma.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {violacoes.map((v, i) => (
              <li key={i} className={`flex items-start gap-2.5 rounded-controle border-2 p-3 text-base ${v.excecaoDoLider ? "border-atencao-texto bg-atencao-fundo text-atencao-texto" : "border-erro bg-erro-fundo text-erro-texto"}`}>
                <Icone nome={v.excecaoDoLider ? "alerta" : "fechar"} tamanho={22} className="mt-px" />
                <span>{semBuracos(v.texto)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-flexibilizadas" className="flex flex-col gap-2">
        <h2 id="titulo-flexibilizadas" className="font-titulo text-xl font-extrabold text-tinta">Preferências flexibilizadas</h2>
        {flexibilizacoes.length === 0 ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhuma.</p>
        ) : (
          <ul className="flex list-disc flex-col gap-1 pl-6 text-base">
            {flexibilizacoes.map((f, i) => <li key={i}>{f.texto}</li>)}
          </ul>
        )}
      </section>

      <section aria-labelledby="titulo-abertas" className="flex flex-col gap-2">
        <h2 id="titulo-abertas" className="font-titulo text-xl font-extrabold text-tinta">Vagas em aberto (alerta)</h2>
        {vagasEmAberto.length === 0 ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhuma vaga em aberto.</p>
        ) : (
          <ul className="flex list-disc flex-col gap-1 pl-6 text-base">
            {vagasEmAberto.map((v, i) => <li key={i}>{textoDaVagaEmAberto({ data: v.data, rotulo: v.rotulo || "vaga sem rótulo" })}</li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
