"use client";
// Escolha das datas de uma consulta (RF-002, RF-003): data a data, ou o atalho "todos os <dia da
// semana> de <mês>", ou os cultos de um período (031). As datas escolhidas ficam numa lista editável (com rótulo opcional) e seguem
// para a ação do servidor num campo escondido (JSON). Usa o campo de data do próprio navegador:
// sem biblioteca de calendário (constitution II).
import { useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO } from "@/components/estilos-campo";
import type { CultoParaEscala } from "@/lib/cultos/tipos";
import { formatarHorario } from "@/lib/escalas/datas";
import { DIAS_DA_SEMANA, datasDoDiaDaSemana, formatarDataConsulta } from "@/lib/disponibilidade/datas";
import { MAX_DATAS_POR_CONSULTA, type DataDaConsulta } from "@/lib/disponibilidade/validacao";

type Props = {
  /** "Hoje" em São Paulo (AAAA-MM-DD), calculado no servidor: nenhuma data anterior é aceita. */
  hoje: string;
  inicial?: DataDaConsulta[];
  /** Quantas datas a consulta já tem (ao adicionar a uma consulta existente), para o limite de 31. */
  jaExistentes?: number;
  /** Cultos de hoje em diante (031). */
  cultos?: CultoParaEscala[];
};

type Item = DataDaConsulta & { titulo?: string };
const chaveDe = (d: Item) => d.ocorrencia_id ?? d.data;
const ordem = (a: Item, b: Item) => a.data.localeCompare(b.data) || (a.titulo ?? "").localeCompare(b.titulo ?? "");

export function SeletorDatas({ hoje, inicial = [], jaExistentes = 0, cultos = [] }: Props) {
  const [lista, setLista] = useState<Item[]>(inicial);
  const [de, setDe] = useState(hoje);
  const [ate, setAte] = useState("");
  const [dataNova, setDataNova] = useState("");
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const [diaDaSemana, setDiaDaSemana] = useState(0);
  const [alerta, setAlerta] = useState("");

  const limite = MAX_DATAS_POR_CONSULTA - jaExistentes;

  function incluir(novas: string[]) {
    const existentes = new Set(lista.filter((d) => !d.ocorrencia_id).map((d) => d.data));
    const aceitas = novas.filter((d) => !existentes.has(d));
    if (lista.length + aceitas.length > limite) {
      setAlerta(`Uma consulta pode ter no máximo ${MAX_DATAS_POR_CONSULTA} datas.`);
      return;
    }
    setAlerta(novas.length > 0 && aceitas.length === 0 ? "Essas datas já estão na lista." : "");
    setLista((atual) => [...atual, ...aceitas.map((data) => ({ data, rotulo: "" }))].sort(ordem));
  }

  function adicionarCultos() {
    if (!ate) return setAlerta("Escolha até quando vai o período.");
    const doPeriodo = cultos.filter((c) => c.data >= de && c.data <= ate);
    if (doPeriodo.length === 0) return setAlerta("Não há cultos marcados neste período.");
    const existentes = new Set(lista.map(chaveDe));
    const novos = doPeriodo.filter((c) => !existentes.has(c.ocorrencia_id));
    if (novos.length === 0) return setAlerta("Os cultos deste período já estão na lista.");
    if (lista.length + novos.length > limite) return setAlerta(`Uma consulta pode ter no máximo ${MAX_DATAS_POR_CONSULTA} datas. Escolha um período menor.`);
    setAlerta("");
    setLista((atual) =>
      [...atual, ...novos.map((c) => ({
        data: c.data,
        rotulo: "",
        ocorrencia_id: c.ocorrencia_id,
        titulo: `${c.hora_inicio ? `${formatarHorario(c.hora_inicio)} · ` : ""}${c.titulo}`,
      }))].sort(ordem),
    );
  }

  function adicionarUma() {
    if (!dataNova) return setAlerta("Escolha uma data.");
    if (dataNova < hoje) return setAlerta("A data não pode ser anterior a hoje.");
    incluir([dataNova]);
    setDataNova("");
  }

  function adicionarDoMes() {
    const [ano, m] = mes.split("-").map(Number);
    if (!ano || !m) return setAlerta("Escolha o mês.");
    const datas = datasDoDiaDaSemana(ano, m, diaDaSemana, hoje);
    if (datas.length === 0) return setAlerta("Não há datas desse dia da semana neste mês a partir de hoje.");
    incluir(datas);
  }

  const nomeMes = (() => {
    const [ano, m] = mes.split("-").map(Number);
    if (!ano || !m) return "o mês";
    return new Date(Date.UTC(ano, m - 1, 1)).toLocaleDateString("pt-BR", { month: "long", timeZone: "UTC" });
  })();

  return (
    <fieldset className="flex min-w-0 flex-col gap-4 rounded-cartao border border-borda bg-superficie p-4">
      <legend className="px-1 text-base font-semibold">Datas da consulta</legend>
      <input type="hidden" name="datas" value={JSON.stringify(lista.map(({ data, rotulo, ocorrencia_id }) => ({ data, rotulo, ocorrencia_id })))} />

      {cultos.length > 0 && (
        <div className="flex flex-col gap-2 border-b border-borda pb-4">
          <p className="text-base font-medium">Cultos de um período</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="cultos-de" className="text-sm text-tinta-suave">De</label>
              <input id="cultos-de" type="date" min={hoje} value={de} onChange={(e) => setDe(e.target.value)} className={`${CLASSES_CAMPO} min-w-0`} />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="cultos-ate" className="text-sm text-tinta-suave">Até</label>
              <input id="cultos-ate" type="date" min={de || hoje} value={ate} onChange={(e) => setAte(e.target.value)} className={`${CLASSES_CAMPO} min-w-0`} />
            </div>
          </div>
          <button type="button" onClick={adicionarCultos} className={classesBotao("secundario")}>
            Adicionar os cultos do período
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="nova-data" className="text-base font-medium">Escolher uma data</label>
        <div className="flex gap-2">
          <input id="nova-data" type="date" min={hoje} value={dataNova} onChange={(e) => setDataNova(e.target.value)}
                 className={`${CLASSES_CAMPO} min-w-0 flex-1`} />
          <button type="button" onClick={adicionarUma} className={`${classesBotao("secundario")} !w-auto`}>
            Adicionar data
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-borda pt-3">
        <p className="text-base font-medium">Ou todos os dias da semana de um mês</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="atalho-mes" className="text-sm text-tinta-suave">Mês</label>
            <input id="atalho-mes" type="month" value={mes} min={hoje.slice(0, 7)} onChange={(e) => setMes(e.target.value)}
                   className={`${CLASSES_CAMPO} min-w-0`} />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="atalho-dia" className="text-sm text-tinta-suave">Dia da semana</label>
            <select id="atalho-dia" value={diaDaSemana} onChange={(e) => setDiaDaSemana(Number(e.target.value))}
                    className={`${CLASSES_CAMPO} min-w-0`}>
              {DIAS_DA_SEMANA.map((nome, i) => <option key={nome} value={i}>{nome}</option>)}
            </select>
          </div>
        </div>
        <button type="button" onClick={adicionarDoMes} className={classesBotao("secundario")}>
          Adicionar todos os dias ({DIAS_DA_SEMANA[diaDaSemana]}) de {nomeMes}
        </button>
      </div>

      {alerta && <p role="alert" className="text-base font-medium text-erro">{alerta}</p>}

      <div>
        <p className="text-base font-medium" aria-live="polite">
          {lista.length} de {limite} datas
        </p>
        {lista.length === 0 ? (
          <p className="text-base text-tinta-suave">Nenhuma data escolhida ainda.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {lista.map((d, i) => {
              const nome = `${formatarDataConsulta(d.data)}${d.titulo ? `, ${d.titulo}` : ""}`;
              const remover = (
                <button type="button" onClick={() => setLista((atual) => atual.filter((_, j) => j !== i))}
                        aria-label={`Remover ${nome}`} className={`${classesBotao("secundario")} !w-auto`}>
                  Remover
                </button>
              );
              return (
                <li key={chaveDe(d)} className="flex flex-col gap-2 rounded-controle bg-fundo p-3">
                  <p className="text-base font-semibold">{formatarDataConsulta(d.data)}</p>
                  <div className="flex items-center gap-2">
                    {d.ocorrencia_id ? (
                      <p className="min-w-0 flex-1 break-words text-base">{d.titulo}</p>
                    ) : (
                      <>
                        <label htmlFor={`rotulo-${d.data}`} className="sr-only">Rótulo de {formatarDataConsulta(d.data)}</label>
                        <input id={`rotulo-${d.data}`} type="text" maxLength={40} placeholder="Rótulo (opcional), ex.: Culto especial"
                               value={d.rotulo}
                               onChange={(e) => setLista((atual) => atual.map((x, j) => (j === i ? { ...x, rotulo: e.target.value } : x)))}
                               className={`${CLASSES_CAMPO} min-w-0 flex-1`} />
                      </>
                    )}
                    {remover}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </fieldset>
  );
}
