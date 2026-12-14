"use client";
// A tela dos relatórios (feature 020). Escolhe escopo e período, pede os números ao servidor SEM recarregar a página e lembra a última escolha só no aparelho.
// Duas chamadas: o RESUMO (cartões, ou a visão geral) aparece primeiro e os DETALHES (listas, estudos, equilíbrio) carregam depois. Cada pedido tem um número; a resposta
// de um pedido antigo é descartada (vale sempre o último). Se uma consulta falha, o que já estava na tela fica, com a mensagem e "Tentar de novo".
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { BotoesSaidaRelatorio } from "@/components/BotoesSaidaRelatorio";
import { EquilibrioEscalas } from "@/components/EquilibrioEscalas";
import { FiltrosRelatorio, type OpcaoDeEscopo } from "@/components/FiltrosRelatorio";
import { NumerosDoRelatorio, SecaoDisponibilidade, SecaoEstudos, SecaoPendencias } from "@/components/SecoesRelatorio";
import { VisaoGeralMinisterios } from "@/components/VisaoGeralMinisterios";
import { CHAVE_ESCOLHA, gravarEscolha, lerEscolha, type Escolha } from "@/lib/relatorios/escolha";
import { calcularPeriodo, formatarData, hojeEmSaoPaulo } from "@/lib/relatorios/periodo";
import { TEXTOS } from "@/lib/relatorios/texto";
import { ESCOPO_TODOS, type RespostaDetalhes, type RespostaResumo } from "@/lib/relatorios/tipos";

class ErroDeResposta extends Error {
  constructor(readonly status: number) {
    super("resposta");
  }
}

async function buscar<T>(consulta: string, bloco: "resumo" | "detalhes", sinal: AbortSignal): Promise<T> {
  const resposta = await fetch(`/relatorios/dados?${consulta}&bloco=${bloco}`, { signal: sinal, cache: "no-store" });
  if (!resposta.ok) throw new ErroDeResposta(resposta.status);
  return (await resposta.json()) as T;
}

type Guardado<T> = { chave: string; escopo: string; valor: T };
type Falha = { chave: string; status: number };

const naoAssinar = () => () => {};
const inscreverArmazenamento = (alerta: () => void) => {
  window.addEventListener("storage", alerta);
  return () => window.removeEventListener("storage", alerta);
};
const lerBruto = () => {
  try {
    return window.localStorage.getItem(CHAVE_ESCOLHA);
  } catch {
    return null;
  }
};

export function PainelRelatorios({ escopos }: { escopos: OpcaoDeEscopo[] }) {
  const ids = useMemo(() => escopos.map((e) => e.id), [escopos]);
  // A escolha lembrada vem do aparelho (no servidor ela não existe): `hidratado` evita pedir números antes de saber qual é a escolha. Quem muda um filtro passa a valer
  // por `alterada`, que tem prioridade sobre o que estava guardado.
  const hidratado = useSyncExternalStore(naoAssinar, () => true, () => false);
  const bruto = useSyncExternalStore(inscreverArmazenamento, lerBruto, () => null);
  const [alterada, setAlterada] = useState<Escolha | null>(null);
  const escolha = useMemo(() => alterada ?? lerEscolha(ids, { getItem: () => bruto }), [alterada, ids, bruto]);

  const [resumo, setResumo] = useState<Guardado<RespostaResumo> | null>(null);
  const [detalhes, setDetalhes] = useState<Guardado<RespostaDetalhes> | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const periodo = useMemo(
    () => calcularPeriodo(escolha.periodo, hojeEmSaoPaulo(), { de: escolha.de, ate: escolha.ate }),
    [escolha.periodo, escolha.de, escolha.ate],
  );
  const erroPeriodo = escolha.periodo === "personalizado" && !periodo.ok ? periodo.erro : undefined;

  const consulta = useMemo(() => {
    const p = new URLSearchParams({ escopo: escolha.escopo, periodo: escolha.periodo });
    if (escolha.periodo === "personalizado") {
      p.set("de", escolha.de);
      p.set("ate", escolha.ate);
    }
    return p.toString();
  }, [escolha]);
  const chave = `${consulta}#${tentativa}`;
  const escopoPedido = escolha.escopo;
  const podePedir = hidratado && periodo.ok && escopoPedido !== "";

  useEffect(() => {
    if (!podePedir) return;
    const controle = new AbortController();
    let cancelado = false;
    (async () => {
      try {
        const r = await buscar<RespostaResumo>(consulta, "resumo", controle.signal);
        if (cancelado) return;
        setResumo({ chave, escopo: escopoPedido, valor: r });
        if (escopoPedido !== ESCOPO_TODOS) {
          const d = await buscar<RespostaDetalhes>(consulta, "detalhes", controle.signal);
          if (cancelado) return;
          setDetalhes({ chave, escopo: escopoPedido, valor: d });
        }
      } catch (e) {
        if (cancelado || (e instanceof DOMException && e.name === "AbortError")) return;
        setFalha({ chave, status: e instanceof ErroDeResposta ? e.status : 0 });
      }
    })();
    // A resposta de um pedido antigo é descartada: ao mudar o filtro, o pedido anterior é cancelado e ignorado.
    return () => {
      cancelado = true;
      controle.abort();
    };
  }, [podePedir, consulta, chave, escopoPedido]);

  function mudar(nova: Escolha) {
    // Ao escolher "Personalizado" pela primeira vez, as datas começam no mês atual (a pessoa só ajusta).
    if (nova.periodo === "personalizado" && !nova.de && !nova.ate) {
      const mes = calcularPeriodo("este-mes", hojeEmSaoPaulo());
      if (mes.ok) nova = { ...nova, de: mes.de, ate: mes.ate };
    }
    setAlterada(nova);
    gravarEscolha(nova);
  }

  // O que aparece: sempre o último resumo recebido (mesmo de um pedido anterior) até chegar o novo; os detalhes só se forem do mesmo pedido do resumo mostrado.
  const detalhesAtuais = resumo && detalhes && detalhes.chave === resumo.chave ? detalhes : null;
  const falhaAtual = falha && falha.chave === chave ? falha : null;
  const resumoAtual = resumo?.chave === chave;
  const completo = resumoAtual && (escopoPedido === ESCOPO_TODOS || detalhes?.chave === chave);
  const carregando = podePedir && !completo && !falhaAtual;
  const erro = falhaAtual ? (falhaAtual.status === 404 ? "Este relatório não está disponível para você." : resumo ? TEXTOS.erroConsulta : TEXTOS.erroSemNumeros) : null;
  const dados = resumo?.valor ?? null;
  const escopoDosDados = resumo?.escopo ?? null;
  return (
    <div className="flex flex-col gap-6">
      {/* Filtros e botões de saída na mesma linha no computador largo (xl, 1280 px ou mais); abaixo disso, um sobre o outro como sempre. Os campos ficam um pouco mais estreitos
          nessa linha para os botões caberem ao lado. */}
      <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between xl:[&_form>div:nth-child(1)]:w-60 xl:[&_form>div:nth-child(2)]:w-48">
        <FiltrosRelatorio escolha={escolha} escopos={escopos} erroPeriodo={erroPeriodo} aoMudar={mudar} />
        <BotoesSaidaRelatorio consulta={consulta} desabilitado={!periodo.ok} />
      </div>

      <div aria-live="polite" aria-busy={carregando} className="flex flex-col gap-2">
        {carregando && <p className="text-base text-tinta-suave">Atualizando os números…</p>}
        {!carregando && dados && (
          <p className="text-base text-tinta-suave">
            Período: <strong>{formatarData(dados.de)} a {formatarData(dados.ate)}</strong>
          </p>
        )}
        {erro && (
          <div role="alert" className="flex flex-col gap-3 rounded-cartao border border-atencao-texto/30 bg-atencao-fundo p-4 text-base text-atencao-texto">
            <p className="flex items-start gap-2">
              <Icone nome="alerta" tamanho={22} className="mt-0.5 shrink-0" />
              <span>{erro}</span>
            </p>
            <button type="button" onClick={() => setTentativa((n) => n + 1)} className={`${classesBotao("primario")} sm:!w-fit`}>
              Tentar de novo
            </button>
          </div>
        )}
      </div>

      {!dados && !erro && <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Carregando o resumo…</p>}

      {dados && "visaoGeral" in dados && <VisaoGeralMinisterios linhas={dados.visaoGeral} />}

      {dados && "resumo" in dados && (
        <>
          <NumerosDoRelatorio resumo={dados.resumo} de={dados.de} ate={dados.ate} />
          {!detalhesAtuais && !erro && <p aria-busy="true" className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Carregando os detalhes…</p>}
          {!detalhesAtuais && erro && <p className="text-base text-tinta-suave">Os detalhes não puderam ser carregados. Use “Tentar de novo”.</p>}
          {detalhesAtuais && escopoDosDados && (
            // No celular as quatro seções seguem empilhadas na ordem de sempre. A partir de `xl`, Pendências e Disponibilidade ficam lado a lado e o Equilíbrio e
            // os Estudos ocupam a linha inteira abaixo (a ordem visual muda só aí, por `order`).
            <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
              <SecaoPendencias pendencias={detalhesAtuais.valor.pendencias} className="xl:order-1" />
              <EquilibrioEscalas linhas={detalhesAtuais.valor.equilibrio} className="xl:order-3 xl:col-span-2" />
              <SecaoDisponibilidade consultas={detalhesAtuais.valor.disponibilidade} ministerioId={escopoDosDados} className="xl:order-2" />
              <SecaoEstudos estudos={detalhesAtuais.valor.estudos} className="xl:order-4 xl:col-span-2" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
