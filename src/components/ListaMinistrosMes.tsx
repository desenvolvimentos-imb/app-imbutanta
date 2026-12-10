"use client";
// Ministros do mês (RF-031, RF-032): pessoas com aptidão em Ministro de Louvor, cada uma com uma data
// opcional. Mostra a DIVERGÊNCIA entre o número de nomes e o de datas ("3 nomes para 4 datas") e a
// lista segue para a ação num campo escondido (JSON). A regra final está no motor (validarPedido).
import { useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { classesCartao } from "@/components/base/Cartao";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";

export type MinistroDaLista = { pessoa: string; data: string | null };

type Props = {
  pessoas: { id: string; nome: string }[];
  datasEscolhidas: string[];
  inicial: MinistroDaLista[];
};

const estilo = CLASSES_CAMPO;

export function ListaMinistrosMes({ pessoas, datasEscolhidas, inicial }: Props) {
  const [lista, setLista] = useState<MinistroDaLista[]>(inicial);
  const [pessoa, setPessoa] = useState("");
  const [data, setData] = useState("");
  const nomeDe = (id: string) => pessoas.find((p) => p.id === id)?.nome ?? "";
  const livres = pessoas.filter((p) => !lista.some((m) => m.pessoa === p.id));

  const n = lista.length;
  const d = datasEscolhidas.length;
  const diverge = n > 0 && n !== d;

  function adicionar() {
    if (!pessoa) return;
    setLista((atual) => [...atual, { pessoa, data: data || null }]);
    setPessoa("");
    setData("");
  }

  return (
    <fieldset className="min-w-0 flex flex-col gap-3">
      <legend className="font-titulo text-lg font-extrabold">3. Ministros do mês (opcional)</legend>
      <p className="text-base text-tinta-suave">
        Sem lista, o app sugere ministros de forma equilibrada. Com lista, a quantidade de nomes precisa ser igual à de datas.
      </p>
      <input type="hidden" name="ministros" value={JSON.stringify(lista)} />

      {n > 0 && (
        <p role={diverge ? "alert" : "status"}
           className={`rounded-controle border-2 p-3 text-base font-bold ${diverge ? "border-erro bg-erro-fundo text-erro-texto" : "border-marca bg-marca-clara text-marca"}`}>
          {n} {n === 1 ? "nome" : "nomes"} para {d} {d === 1 ? "data" : "datas"}
          {diverge ? ": ajuste a lista antes de gerar." : "."}
        </p>
      )}

      {n > 0 && (
        <ul className="flex flex-col gap-2">
          {lista.map((m) => (
            <li key={m.pessoa} className={`${classesCartao("padrao")} flex items-center justify-between gap-3 p-3!`}>
              <span className="text-base">
                <strong>{nomeDe(m.pessoa)}</strong>
                {m.data ? ` em ${formatarDataConsulta(m.data)}` : " (data a distribuir)"}
              </span>
              <button type="button" onClick={() => setLista((atual) => atual.filter((x) => x.pessoa !== m.pessoa))}
                      aria-label={`Remover ${nomeDe(m.pessoa)} da lista de ministros`}
                      className={`${classesBotao("secundario")} w-auto px-4`}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className={`${classesCartao("padrao")} flex flex-col gap-3`}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ministro-pessoa" className={CLASSES_ROTULO}>Ministro</label>
          <select id="ministro-pessoa" value={pessoa} onChange={(e) => setPessoa(e.target.value)} className={estilo}>
            <option value="">Escolha uma pessoa</option>
            {livres.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ministro-data" className={CLASSES_ROTULO}>Data (opcional)</label>
          <select id="ministro-data" value={data} onChange={(e) => setData(e.target.value)} className={estilo}>
            <option value="">Sem data definida (o app distribui)</option>
            {datasEscolhidas.map((x) => <option key={x} value={x}>{formatarDataConsulta(x)}</option>)}
          </select>
        </div>
        <button type="button" onClick={adicionar} disabled={!pessoa}
                className={`${classesBotao("secundario")} disabled:opacity-60`}>
          Adicionar ministro
        </button>
      </div>
    </fieldset>
  );
}
