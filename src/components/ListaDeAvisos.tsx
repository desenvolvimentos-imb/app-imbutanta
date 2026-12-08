"use client";
// Lista de avisos (feature 015, RF-003 a RF-007; contracts/rotas-e-telas.md): agrupada por dia, do mais recente ao mais antigo, com a situação em
// texto e em forma (nunca só cor), filtros, "Marcar todos como lidos" e "Carregar mais". Abrir um aviso passa por /avisos/[id], que o marca como lido.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { carregarMaisAvisos, marcarTodosComoLidosAcao } from "@/app/(app)/avisos/actions";
import { agruparPorDia, horaDoAviso } from "@/lib/avisos/agrupar-por-dia";
import { mensagemDoAviso } from "@/lib/avisos/mensagem";
import { NOME_DA_CATEGORIA, situacaoDoAviso, type Aviso, type Categoria } from "@/lib/avisos/tipos";
import type { FiltroDeAvisos } from "@/lib/avisos/consultas";

const ICONE: Record<Categoria, string> = { escalas_trocas: "📅", disponibilidade: "🗳️", informativos: "📰", estudos: "📖", gestao: "🛠️" };

function Selo({ aviso }: { aviso: Aviso }) {
  const situacao = situacaoDoAviso(aviso);
  if (situacao === "novo") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-900 px-2 text-sm font-bold text-white">
        <span aria-hidden="true">●</span>
        <span>Novo</span>
      </span>
    );
  }
  if (situacao === "resolvido") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-green-800 px-2 text-sm font-semibold text-green-900">
        <span aria-hidden="true">✓</span>
        <span>Resolvido</span>
      </span>
    );
  }
  return <span className="px-2 text-sm text-slate-700">Lido</span>;
}

type Props = { filtro: FiltroDeAvisos; avisosIniciais: Aviso[]; cursorInicial: string | null; naoLidos: number };

export function ListaDeAvisos({ filtro, avisosIniciais, cursorInicial, naoLidos }: Props) {
  const roteador = useRouter();
  const [avisos, setAvisos] = useState(avisosIniciais);
  const [cursor, setCursor] = useState(cursorInicial);
  const [faltam, setFaltam] = useState(naoLidos);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  const grupos = useMemo(() => agruparPorDia(avisos), [avisos]);

  function trocarFiltro(novo: FiltroDeAvisos) {
    if (novo !== filtro) roteador.replace(novo === "nao_lidos" ? "/avisos?filtro=nao_lidos" : "/avisos");
  }

  function carregarMais() {
    if (!cursor) return;
    setErro(null);
    iniciar(async () => {
      const r = await carregarMaisAvisos(filtro, cursor);
      if (!r.ok) return setErro(r.erro);
      setAvisos((atual) => [...atual, ...r.avisos]);
      setCursor(r.proximoCursor);
    });
  }

  function marcarTodos() {
    setErro(null);
    iniciar(async () => {
      const r = await marcarTodosComoLidosAcao();
      if (!r.ok) return setErro(r.erro);
      const agora = new Date().toISOString();
      setAvisos((atual) =>
        filtro === "nao_lidos"
          ? []
          : atual.map((a) => (a.lido_em === null && a.resolvido_em === null ? { ...a, lido_em: agora } : a)),
      );
      setCursor((c) => (filtro === "nao_lidos" ? null : c));
      setFaltam(0);
      roteador.refresh();
    });
  }

  const botaoFiltro = (valor: FiltroDeAvisos, rotulo: string) => (
    <button
      type="button"
      aria-pressed={filtro === valor}
      onClick={() => trocarFiltro(valor)}
      className={`min-h-11 rounded-lg border px-4 font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 ${
        filtro === valor ? "border-blue-900 bg-blue-900 text-white" : "border-slate-500 bg-white text-slate-900 hover:bg-slate-100"
      }`}
    >
      {rotulo}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-2" role="group" aria-label="Filtro dos avisos">
          {botaoFiltro("todos", "Todos")}
          {botaoFiltro("nao_lidos", "Não lidos")}
        </div>
        <button
          type="button"
          onClick={marcarTodos}
          disabled={faltam === 0 || ocupado}
          className="min-h-11 rounded-lg border border-slate-500 bg-white px-4 font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60 sm:ml-auto"
        >
          Marcar todos como lidos
        </button>
      </div>

      {erro && (
        <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-red-900">
          {erro}
        </p>
      )}

      {avisos.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg">{filtro === "nao_lidos" ? "Você não tem avisos novos." : "Nenhum aviso por enquanto."}</p>
      ) : (
        grupos.map((g) => (
          <section key={g.dia} aria-labelledby={`dia-${g.dia}`} className="flex flex-col gap-2">
            <h2 id={`dia-${g.dia}`} className="text-lg font-bold capitalize">
              {g.rotulo}
            </h2>
            <ul className="flex flex-col gap-2">
              {g.itens.map((a) => {
                const novo = situacaoDoAviso(a) === "novo";
                return (
                  <li key={a.id}>
                    {/* Sem pré-carregamento: abrir o aviso o marca como lido, e carregar antecipado marcaria sem a pessoa abrir (D13). */}
                    <Link
                      href={`/avisos/${a.id}`}
                      prefetch={false}
                      className={`flex min-h-11 flex-col gap-1 rounded-lg border p-3 hover:bg-slate-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 ${
                        novo ? "border-l-8 border-blue-900 bg-blue-50 font-semibold" : "border-slate-400"
                      }`}
                    >
                      <span className="flex flex-wrap items-center gap-2 text-sm text-slate-800">
                        <span aria-hidden="true">{ICONE[a.categoria]}</span>
                        <span>{NOME_DA_CATEGORIA[a.categoria]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{horaDoAviso(a.criado_em)}</span>
                        <Selo aviso={a} />
                      </span>
                      <span className="text-lg">{mensagemDoAviso(a.tipo, a.dados)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      {cursor && (
        <button
          type="button"
          onClick={carregarMais}
          disabled={ocupado}
          className="min-h-12 rounded-lg border border-slate-500 bg-white px-4 font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60"
        >
          {ocupado ? "Aguarde..." : "Carregar mais"}
        </button>
      )}
    </div>
  );
}
