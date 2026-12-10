"use client";
// Lista de avisos (feature 015, RF-003 a RF-007; contracts/rotas-e-telas.md): agrupada por dia, do mais recente ao mais antigo, com a situação em
// texto e em forma (nunca só cor), filtros, "Marcar todos como lidos" e "Carregar mais". Abrir um aviso passa por /avisos/[id], que o marca como lido.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { carregarMaisAvisos, marcarTodosComoLidosAcao } from "@/app/(app)/avisos/actions";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone, type NomeDoIcone } from "@/components/base/Icone";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { MensagemErro } from "@/components/MensagemErro";
import { agruparPorDia, horaDoAviso } from "@/lib/avisos/agrupar-por-dia";
import { mensagemDoAviso } from "@/lib/avisos/mensagem";
import { NOME_DA_CATEGORIA, situacaoDoAviso, type Aviso, type Categoria } from "@/lib/avisos/tipos";
import type { FiltroDeAvisos } from "@/lib/avisos/consultas";

// Um ícone desenhado por área (nada de emoji: ele muda de aparência em cada aparelho).
const ICONE: Record<Categoria, NomeDoIcone> = { escalas_trocas: "calendario", disponibilidade: "enquete", informativos: "informativos", estudos: "livro", gestao: "pessoas", agenda: "calendario" };

/** A situação em forma e em texto: o não lido tem ponto E negrito (e o texto "Novo" para leitor de tela); o resolvido, etiqueta; o lido, o texto "Lido" só para leitor de tela. */
function Situacao({ aviso }: { aviso: Aviso }) {
  const situacao = situacaoDoAviso(aviso);
  if (situacao === "novo") return <span className="sr-only">Novo</span>;
  if (situacao === "resolvido") {
    return (
      <Etiqueta tom="sucesso" icone="confirmar">
        Resolvido
      </Etiqueta>
    );
  }
  return <span className="sr-only">Lido</span>;
}

type Props = { filtro: FiltroDeAvisos; avisosIniciais: Aviso[]; cursorInicial: string | null; naoLidos: number };

export function ListaDeAvisos({ filtro, avisosIniciais, cursorInicial, naoLidos }: Props) {
  const roteador = useRouter();
  const [avisos, setAvisos] = useState(avisosIniciais);
  const [cursor, setCursor] = useState(cursorInicial);
  const [faltam, setFaltam] = useState(naoLidos);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();
  // Qual botão iniciou a ação em andamento: só ele mostra o indicador, os dois ficam sem aceitar toque enquanto ela dura.
  const [qual, setQual] = useState<"mais" | "todos" | null>(null);
  const grupos = useMemo(() => agruparPorDia(avisos), [avisos]);

  function trocarFiltro(novo: FiltroDeAvisos) {
    if (novo !== filtro) roteador.replace(novo === "nao_lidos" ? "/avisos?filtro=nao_lidos" : "/avisos");
  }

  function carregarMais() {
    if (!cursor || ocupado) return;
    setErro(null);
    setQual("mais");
    iniciar(async () => {
      const r = await carregarMaisAvisos(filtro, cursor);
      if (!r.ok) return setErro(r.erro);
      setAvisos((atual) => [...atual, ...r.avisos]);
      setCursor(r.proximoCursor);
    });
  }

  function marcarTodos() {
    if (ocupado) return;
    setErro(null);
    setQual("todos");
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
      className={`flex min-h-11 flex-1 items-center justify-center rounded-[11px] px-3 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${
        filtro === valor ? "bg-superficie font-extrabold text-marca shadow-seletor" : "font-bold text-tinta-suave hover:bg-superficie/60"
      }`}
    >
      {rotulo}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Mesmo visual do controle segmentado, mas aqui são botões (o filtro troca a lista nesta tela, não leva a outra). */}
      <div className="flex gap-1 rounded-controle bg-trilho p-1" role="group" aria-label="Filtro dos avisos">
        {botaoFiltro("todos", "Todos")}
        {botaoFiltro("nao_lidos", "Não lidos")}
      </div>
      <div className="flex justify-end">
        <BotaoDeAcao variante="link" onClick={marcarTodos} disabled={faltam === 0} ocupado={ocupado && qual === "todos"} textoOcupado="Marcando..." className="px-2 font-bold no-underline">
          Marcar todos como lidos
        </BotaoDeAcao>
      </div>

      <MensagemErro texto={erro ?? undefined} />

      {avisos.length === 0 ? (
        <EstadoVazio icone="sino" titulo={filtro === "nao_lidos" ? "Você não tem avisos novos." : "Nenhum aviso por enquanto."} />
      ) : (
        grupos.map((g) => (
          <section key={g.dia} aria-labelledby={`dia-${g.dia}`} className="flex flex-col gap-2">
            <h2 id={`dia-${g.dia}`} className="px-1 font-corpo text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave">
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
                      className={`flex min-h-14 items-start gap-3 p-3.5 hover:bg-superficie focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${
                        novo ? "rounded-cartao border border-borda bg-superficie" : "rounded-cartao"
                      }`}
                    >
                      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marca-clara text-marca">
                        <Icone nome={ICONE[a.categoria]} tamanho={20} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className={`break-words text-base leading-snug ${novo ? "font-extrabold" : "font-semibold"}`}>{mensagemDoAviso(a.tipo, a.dados)}</span>
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-tinta-suave">
                          <span>{NOME_DA_CATEGORIA[a.categoria]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{horaDoAviso(a.criado_em)}</span>
                          <Situacao aviso={a} />
                        </span>
                      </span>
                      {novo && <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-full bg-erro" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      {cursor && (
        <BotaoDeAcao variante="secundario" onClick={carregarMais} ocupado={ocupado && qual === "mais"} textoOcupado="Carregando...">
          Carregar mais
        </BotaoDeAcao>
      )}
    </div>
  );
}
