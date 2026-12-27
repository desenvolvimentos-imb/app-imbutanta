"use client";
// Calendário do mês (024, RF-006/RF-007). `role="grid"` com UMA célula na ordem de tabulação (as demais por seta). Cada dia mostra marca com
// símbolo + número (nunca só cor); a partir de 1024 px também os primeiros títulos e "+N". Tocar/Enter em um dia abre a lista dele logo abaixo
// (estado só do cliente). Setas, Home/End e PageUp/PageDown seguem `moverFoco`; fora da grade, muda o mês pela URL.
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Icone } from "@/components/base/Icone";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { CartaoEvento } from "@/components/CartaoEvento";
import { moverFoco, montarGrade, type TeclaDaGrade } from "@/lib/agenda/grade";
import { rotuloDoDia, textoDaData } from "@/lib/agenda/formatar";
import { enderecoDaAgenda } from "@/lib/agenda/url";
import type { Filtro } from "@/lib/agenda/filtros";
import { DADOS_DO_TIPO, type Ocorrencia } from "@/lib/agenda/tipos";

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const TECLAS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

export function GradeDoMes({ mes, hoje, itens, filtro }: { mes: string; hoje: string; itens: Ocorrencia[]; filtro: Filtro }) {
  const router = useRouter();
  const semanas = useMemo(() => montarGrade(mes, itens, hoje), [mes, itens, hoje]);
  const celulas = semanas.flat();
  const inicial = celulas.some((c) => c.data === hoje && !c.foraDoMes) ? hoje : `${mes}-01`;
  const [foco, setFoco] = useState(inicial);
  const [aberto, setAberto] = useState<string | null>(inicial === hoje ? hoje : null);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const aoTeclar = (e: React.KeyboardEvent, data: string) => {
    if (!TECLAS.has(e.key)) return;
    e.preventDefault();
    const alvo = moverFoco(data, e.key as TeclaDaGrade);
    if (alvo.slice(0, 7) !== mes && !celulas.some((c) => c.data === alvo)) {
      router.push(enderecoDaAgenda({ mes: alvo.slice(0, 7), filtro }), { scroll: false });
      return;
    }
    if (alvo.slice(0, 7) !== mes && (e.key === "PageUp" || e.key === "PageDown")) {
      router.push(enderecoDaAgenda({ mes: alvo.slice(0, 7), filtro }), { scroll: false });
      return;
    }
    setFoco(alvo);
    refs.current[alvo]?.focus();
  };

  const doDia = aberto ? (celulas.find((c) => c.data === aberto)?.itens ?? []) : [];

  return (
    <div className="flex flex-col gap-4">
      <div role="grid" aria-label={`Calendário de ${mes}`} className="overflow-hidden rounded-cartao border border-borda bg-superficie">
        <div role="row" className="grid grid-cols-7 border-b border-borda bg-trilho text-center text-xs font-bold uppercase text-tinta-suave">
          {SEMANA.map((d) => (
            <div key={d} role="columnheader" className="py-2">
              {d}
            </div>
          ))}
        </div>
        {semanas.map((semana, i) => (
          <div key={i} role="row" className="grid grid-cols-7">
            {semana.map((c) => {
              const primeiro = c.itens[0];
              return (
                <div key={c.data} role="gridcell" aria-selected={aberto === c.data} className="min-w-0 border-b border-r border-borda last:border-r-0">
                  <button
                    type="button"
                    ref={(el) => {
                      refs.current[c.data] = el;
                    }}
                    tabIndex={foco === c.data ? 0 : -1}
                    onFocus={() => setFoco(c.data)}
                    onClick={() => setAberto(c.data)}
                    onKeyDown={(e) => aoTeclar(e, c.data)}
                    className={`flex min-h-14 w-full flex-col items-stretch gap-0.5 p-1 text-left focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-marca lg:min-h-28 lg:p-1.5 ${
                      c.foraDoMes ? "bg-fundo text-tinta-suave" : "text-tinta"
                    } ${aberto === c.data ? "bg-marca-clara" : "hover:bg-fundo"}`}
                  >
                    <span className={`inline-flex size-6 items-center justify-center rounded-full text-sm font-bold ${c.hoje ? "bg-marca text-na-marca" : ""}`}>{c.dia}</span>
                    <span className="sr-only">
                      {textoDaData(c.data, false).replace(/^\d+/, "")}
                      {c.hoje ? ", hoje" : ""}, {c.itens.length === 0 ? "sem eventos" : c.itens.length === 1 ? "1 evento" : `${c.itens.length} eventos`}
                    </span>
                    {primeiro && (
                      <span aria-hidden="true" className="inline-flex items-center gap-0.5 text-xs font-extrabold text-marca lg:hidden">
                        <Icone nome={DADOS_DO_TIPO[primeiro.tipo].icone} tamanho={20} className="size-3.5" />
                        {c.itens.length}
                      </span>
                    )}
                    <span aria-hidden="true" className="hidden min-w-0 flex-col gap-0.5 lg:flex">
                      {c.visiveis.map((o) => (
                        <span key={o.ocorrencia_id} className={`flex items-center gap-1 rounded-controle bg-marca-clara px-1 text-xs ${o.cancelada ? "line-through" : ""}`}>
                          <Icone nome={DADOS_DO_TIPO[o.tipo].icone} tamanho={20} className="size-3.5" />
                          <span className="truncate">{o.titulo}</span>
                        </span>
                      ))}
                      {c.maisN > 0 && <span className="text-xs font-bold text-tinta-suave">+{c.maisN}</span>}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {aberto && (
        <section aria-labelledby="dia-aberto" className="flex flex-col gap-2" data-testid="dia-aberto">
          <h2 id="dia-aberto" className="font-titulo text-lg font-extrabold text-tinta first-letter:uppercase">
            {rotuloDoDia(aberto, hoje)}
          </h2>
          {doDia.length === 0 ? (
            <p className="text-base text-tinta-suave">Nenhum evento neste dia.</p>
          ) : (
            <ul className={CLASSES_LINHAS}>
              {doDia.map((o) => (
                <li key={o.ocorrencia_id}>
                  <CartaoEvento o={o} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
