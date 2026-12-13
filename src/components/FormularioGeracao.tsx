"use client";
// Gerar escalas: escolha das datas da consulta, evento e horário; conferência (avisos e a confirmação
// de substituir rascunhos) e geração. Tudo no mesmo formulário e em duas etapas ("Conferir" e depois
// "Gerar escalas"). Em celular os campos empilham; alvos ≥ 44 px. O React 19 limpa os campos depois de
// cada ação do servidor, então eles são recriados (`key`) com os valores devolvidos.
import { useActionState, useState } from "react";
import { gerarEscalas } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { Campo } from "@/components/Campo";
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";
import { classesCartao } from "@/components/base/Cartao";
import { MensagemErro } from "@/components/MensagemErro";
import { AcoesDoFormulario, FormularioEmSecoes, SecaoDeFormulario } from "@/components/padroes/FormularioEmSecoes";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { EditorRestricoesMes } from "@/components/EditorRestricoesMes";
import { ListaMinistrosMes, type MinistroDaLista } from "@/components/ListaMinistrosMes";
import { ResultadoGeracao } from "@/components/ResultadoGeracao";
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
  // Qual botão de envio foi tocado (cada um tem seu `name="etapa"`): só ele mostra o indicador.
  const [tocado, setTocado] = useState<string>("");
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

  return (
    <form action={acao} key={JSON.stringify(estado.valores ?? "inicial") + (estado.etapa ?? "")} className="flex flex-col gap-6">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="consulta" value={consulta.id} />

      <FormularioEmSecoes>
        <SecaoDeFormulario titulo={`1. Datas a gerar (${consulta.titulo})`}>
          <p className="text-base text-tinta-suave">Todas do mesmo mês. Datas que já passaram não podem ser geradas.</p>
          <div className="flex flex-col gap-2">
            {datas.map((d) => (
              <Opcao key={d.data} id={`data-${d.data}`} tipo="caixa" name="datas" value={d.data}
                     checked={marcadas.has(d.data) && !d.passada} disabled={d.passada}
                     onChange={(e) => setMarcadas((atual) => { const n = new Set(atual); if (e.target.checked) n.add(d.data); else n.delete(d.data); return n; })}
                     rotulo={
                       <>
                         {formatarDataConsulta(d.data)}
                         {d.rotulo && <span className="font-normal text-tinta-suave"> ({d.rotulo})</span>}
                         {d.passada && <span className="font-normal text-tinta-suave"> — já passou</span>}
                       </>
                     } />
            ))}
          </div>
        </SecaoDeFormulario>

        <SecaoDeFormulario titulo="2. Evento e horário">
          <Campo nome="evento" rotulo="Nome do evento" obrigatorio={false} maxLength={80}
                 defaultValue={estado.valores?.evento ?? (usaPrefill ? prefill.evento : null) ?? EVENTO_PADRAO} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="horario" className={CLASSES_ROTULO}>Horário de início</label>
            <input id="horario" name="horario" type="time" required className={CLASSES_CAMPO}
                   defaultValue={estado.valores?.horario ?? (usaPrefill ? prefill.horario : null) ?? "19:00"} />
          </div>
          <p className="text-sm text-tinta-suave">Aplicados a todas as datas; dá para ajustar depois, escala por escala.</p>
        </SecaoDeFormulario>

        <ListaMinistrosMes key={`ministros-${mesAtual}-${usaPrefill}`} pessoas={pessoasMinistro} datasEscolhidas={datasEscolhidas}
                           inicial={estado.valores?.ministros ? safeJson<MinistroDaLista>(estado.valores.ministros) : ministrosIniciais} />
        <EditorRestricoesMes key={`restricoes-${mesAtual}-${usaPrefill}`} pessoas={pessoas} funcoes={funcoes} mes={mesAtual} datasDoMes={datasDoMes}
                             inicial={estado.valores?.restricoes ? safeJson<RestricaoForm>(estado.valores.restricoes) : restricoesIniciais} />

        <SecaoDeFormulario larga>
          <MensagemErro texto={estado.erro} />
          {estado.erros && estado.erros.length > 0 && (
            <div role="alert" className="flex items-start gap-2.5 rounded-controle border-2 border-erro bg-erro-fundo p-3 text-base text-erro-texto">
              <Icone nome="alerta" tamanho={22} className="mt-px" />
              <ul className="list-disc pl-5">
                {estado.erros.map((e) => <li key={e.codigo}>{e.mensagem}</li>)}
              </ul>
            </div>
          )}

          {conferindo && (
            <section aria-labelledby="titulo-conferir" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
              <h2 id="titulo-conferir" className="text-lg">5. Conferir antes de gerar</h2>
              {(estado.alertas ?? []).length === 0 ? (
                <p role="status" className="flex items-center gap-2 text-base font-bold text-sucesso-texto">
                  <Icone nome="confirmar" tamanho={22} />
                  Tudo certo: nenhum aviso.
                </p>
              ) : (
                <div role="status" className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base text-atencao-texto">
                  <Icone nome="alerta" tamanho={22} className="mt-px" />
                  <ul className="list-disc pl-5">
                    {estado.alertas!.map((a) => <li key={a.codigo}>{a.mensagem}</li>)}
                  </ul>
                </div>
              )}
              {rascunhos.length > 0 && (
                <Opcao id="confirmar_substituicao" tipo="caixa" name="confirmar_substituicao" value="1"
                       rotulo={`Substituir os rascunhos existentes em ${rascunhos.map(formatarDataConsulta).join("; ")}. As edições feitas neles serão perdidas.`} />
              )}
            </section>
          )}
        </SecaoDeFormulario>
      </FormularioEmSecoes>

      <AcoesDoFormulario>
        {!conferindo ? (
          <BotaoDeAcao type="submit" name="etapa" value="conferir" tamanho="formulario" ocupado={enviando} textoOcupado="Conferindo..." onClick={() => setTocado("conferir")}>
            Conferir antes de gerar
          </BotaoDeAcao>
        ) : (
          <>
            <BotaoDeAcao type="submit" name="etapa" value="gerar" tamanho="formulario" ocupado={enviando && tocado !== "conferir-de-novo"} textoOcupado="Gerando..." onClick={() => setTocado("gerar")}>
              Gerar escalas
            </BotaoDeAcao>
            <BotaoDeAcao type="submit" name="etapa" value="conferir" variante="secundario" tamanho="formulario" ocupado={enviando && tocado === "conferir-de-novo"} textoOcupado="Conferindo..." onClick={() => setTocado("conferir-de-novo")}>
              Conferir de novo
            </BotaoDeAcao>
          </>
        )}
      </AcoesDoFormulario>
    </form>
  );
}
