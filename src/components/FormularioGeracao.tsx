"use client";
// Gerar escalas: escolha das datas da consulta, evento e horário; conferência (avisos e a confirmação
// de substituir rascunhos) e geração. Tudo no mesmo formulário e em duas etapas ("Conferir" e depois
// "Gerar escalas"). Em celular os campos empilham; alvos ≥ 44 px. O React 19 limpa os campos depois de
// cada ação do servidor, então eles são recriados (`key`) com os valores devolvidos.
import { useActionState, useState } from "react";
import { gerarEscalas } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { MensagemErro } from "@/components/MensagemErro";
import { EditorRestricoesMes } from "@/components/EditorRestricoesMes";
import { ListaMinistrosMes, type MinistroDaLista } from "@/components/ListaMinistrosMes";
import { ResultadoGeracao } from "@/components/ResultadoGeracao";
import { classesBotao } from "@/components/estilos-botao";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { EstadoGeracao } from "@/lib/louvor/estado";
import { normalizarNome } from "@/lib/louvor/modelo-escala";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import { EVENTO_PADRAO, type RestricaoForm } from "@/lib/louvor/validacao";
import type { ParticipanteDeApoio } from "@/lib/louvor/dados";

export type DataParaGerar = { data: string; rotulo: string; passada: boolean };

/** O que o líder digitou na última geração do MESMO mês (nunca de outro mês). */
export type PreenchimentoDoMes = {
  mes: string;
  evento: string | null;
  horario: string | null;
  ministros: MinistroDaLista[];
  restricoes: RestricaoForm[];
};

type Props = {
  ministerioId: string;
  consulta: { id: string; titulo: string };
  datas: DataParaGerar[];
  pessoas: ParticipanteDeApoio[];
  funcoes: { id: string; nome: string }[];
  prefill: PreenchimentoDoMes;
};

/** Lê o JSON que a ação devolveu (os campos escondidos); lista vazia se algo estiver estranho. */
function safeJson<T>(texto: string): T[] {
  try {
    const v = JSON.parse(texto);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

export function FormularioGeracao({ ministerioId, consulta, datas, pessoas, funcoes, prefill }: Props) {
  const [estado, acao, enviando] = useActionState<EstadoGeracao, FormData>(gerarEscalas, {});
  // As datas marcadas são controladas aqui: a lista de ministros e as restrições dependem delas.
  const [marcadas, setMarcadas] = useState<Set<string>>(
    () => new Set(estado.valores?.datas ?? datas.filter((d) => !d.passada).map((d) => d.data)));

  if (estado.etapa === "resultado" && estado.resultado) {
    return <ResultadoGeracao ministerioId={ministerioId} resultado={estado.resultado} />;
  }

  const datasEscolhidas = [...marcadas].sort();
  const mesAtual = datasEscolhidas.length > 0 ? primeiroDiaDoMes(datasEscolhidas[0]) : "";
  // Preenchimento anterior só vale para o mesmo mês: ao escolher datas de outro mês, começa vazio.
  const usaPrefill = mesAtual === prefill.mes;
  const ministrosIniciais = usaPrefill ? prefill.ministros : [];
  const restricoesIniciais = usaPrefill ? prefill.restricoes : [];
  const pessoasMinistro = pessoas.filter((p) => p.aptidoes.some((a) => normalizarNome(a.funcao) === "ministro de louvor"));
  const datasDoMes = datas.filter((d) => !d.passada && primeiroDiaDoMes(d.data) === mesAtual).map((d) => d.data);
  const conferindo = estado.etapa === "conferir";
  const rascunhos = estado.datasComRascunho ?? [];
  const estilo = "min-h-12 w-full min-w-0 rounded-lg border border-slate-500 px-3 text-base";

  return (
    <form action={acao} key={JSON.stringify(estado.valores ?? "inicial") + (estado.etapa ?? "")} className="flex flex-col gap-4">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="consulta" value={consulta.id} />

      <fieldset className="min-w-0 flex flex-col gap-1">
        <legend className="text-lg font-semibold">1. Datas a gerar ({consulta.titulo})</legend>
        <p className="text-base text-slate-800">Todas do mesmo mês. Datas que já passaram não podem ser geradas.</p>
        {datas.map((d) => {
          const id = `data-${d.data}`;
          return (
            <label key={d.data} htmlFor={id} className="flex min-h-12 items-center gap-3 text-base">
              <input id={id} type="checkbox" name="datas" value={d.data} checked={marcadas.has(d.data) && !d.passada}
                     onChange={(e) => setMarcadas((atual) => { const n = new Set(atual); if (e.target.checked) n.add(d.data); else n.delete(d.data); return n; })}
                     disabled={d.passada} className="h-6 w-6" />
              <span>
                {formatarDataConsulta(d.data)}
                {d.rotulo && <span className="text-slate-700"> ({d.rotulo})</span>}
                {d.passada && <span className="text-slate-700"> — já passou</span>}
              </span>
            </label>
          );
        })}
      </fieldset>

      <fieldset className="min-w-0 flex flex-col gap-3">
        <legend className="text-lg font-semibold">2. Evento e horário</legend>
        <div className="flex flex-col gap-1">
          <label htmlFor="evento" className="text-base font-medium">Nome do evento</label>
          <input id="evento" name="evento" defaultValue={estado.valores?.evento ?? (usaPrefill ? prefill.evento : null) ?? EVENTO_PADRAO} maxLength={80} className={estilo} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="horario" className="text-base font-medium">Horário de início</label>
          <input id="horario" name="horario" type="time" defaultValue={estado.valores?.horario ?? (usaPrefill ? prefill.horario : null) ?? "19:00"} required className={estilo} />
        </div>
        <p className="text-base text-slate-800">Aplicados a todas as datas; dá para ajustar depois, escala por escala.</p>
      </fieldset>

      <ListaMinistrosMes key={`ministros-${mesAtual}-${usaPrefill}`} pessoas={pessoasMinistro} datasEscolhidas={datasEscolhidas}
                         inicial={estado.valores?.ministros ? safeJson<MinistroDaLista>(estado.valores.ministros) : ministrosIniciais} />
      <EditorRestricoesMes key={`restricoes-${mesAtual}-${usaPrefill}`} pessoas={pessoas} funcoes={funcoes} mes={mesAtual} datasDoMes={datasDoMes}
                           inicial={estado.valores?.restricoes ? safeJson<RestricaoForm>(estado.valores.restricoes) : restricoesIniciais} />

      <MensagemErro texto={estado.erro} />
      {estado.erros && estado.erros.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-950">
          <ul className="list-disc pl-5">
            {estado.erros.map((e) => <li key={e.codigo}>{e.mensagem}</li>)}
          </ul>
        </div>
      )}

      {conferindo && (
        <section aria-labelledby="titulo-conferir" className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
          <h2 id="titulo-conferir" className="text-lg font-semibold">5. Conferir antes de gerar</h2>
          {(estado.avisos ?? []).length === 0 ? (
            <p role="status" className="text-base">Tudo certo: nenhum aviso.</p>
          ) : (
            <div role="status" className="text-base">
              <ul className="list-disc pl-6">
                {estado.avisos!.map((a) => <li key={a.codigo}>{a.mensagem}</li>)}
              </ul>
            </div>
          )}
          {rascunhos.length > 0 && (
            <label htmlFor="confirmar_substituicao" className="flex min-h-12 items-start gap-3 text-base">
              <input id="confirmar_substituicao" type="checkbox" name="confirmar_substituicao" value="1" className="mt-1 h-6 w-6" />
              <span>Substituir os rascunhos existentes em {rascunhos.map(formatarDataConsulta).join("; ")}. As edições feitas neles serão perdidas.</span>
            </label>
          )}
        </section>
      )}

      <div className="flex flex-col gap-3">
        {!conferindo ? (
          <button type="submit" name="etapa" value="conferir" disabled={enviando} className={classesBotao("primario")}>
            {enviando ? "Aguarde..." : "Conferir antes de gerar"}
          </button>
        ) : (
          <>
            <button type="submit" name="etapa" value="gerar" disabled={enviando} className={classesBotao("primario")}>
              {enviando ? "Gerando..." : "Gerar escalas"}
            </button>
            <button type="submit" name="etapa" value="conferir" disabled={enviando} className={classesBotao("secundario")}>
              Conferir de novo
            </button>
          </>
        )}
      </div>
    </form>
  );
}
