"use client";
// Restrições do mês (RF-034): três tipos, SEMPRE válidas só para o mês das datas escolhidas e nunca
// reaproveitadas em outro mês. A lista segue para a ação num campo escondido (JSON); as restrições
// são gravadas só quando o líder manda gerar.
import { useState } from "react";
import { Opcao } from "@/components/base/Opcao";
import { MensagemErro } from "@/components/MensagemErro";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import { rotuloDoMes } from "@/lib/louvor/mes";
import type { RestricaoForm } from "@/lib/louvor/validacao";

type Props = {
  pessoas: { id: string; nome: string }[];
  funcoes: { id: string; nome: string }[];
  /** Primeiro dia do mês das datas escolhidas (vazio quando nenhuma data foi escolhida). */
  mes: string;
  /** Datas da consulta que caem nesse mês (para "só pode em datas específicas"). */
  datasDoMes: string[];
  inicial: RestricaoForm[];
};

// O botão de uma linha da lista não ocupa a largura toda: fica à direita do texto.
const BOTAO_DA_LINHA = `${classesBotao("secundario")} !w-auto shrink-0`;

export function EditorRestricoesMes({ pessoas, funcoes, mes, datasDoMes, inicial }: Props) {
  const [lista, setLista] = useState<RestricaoForm[]>(inicial);
  const [tipo, setTipo] = useState<RestricaoForm["tipo"]>("funcao_proibida");
  const [pessoa, setPessoa] = useState("");
  const [funcao, setFuncao] = useState("");
  const [datas, setDatas] = useState<string[]>([]);
  const [preferido, setPreferido] = useState("2");
  const [maximo, setMaximo] = useState("");
  const [alerta, setAlerta] = useState("");

  const nomePessoa = (id: string) => pessoas.find((p) => p.id === id)?.nome ?? "";
  const nomeFuncao = (id: string) => funcoes.find((f) => f.id === id)?.nome ?? "";

  function adicionar() {
    if (!pessoa) return setAlerta("Escolha a pessoa.");
    if (tipo !== "limite_participacoes" && !funcao) return setAlerta("Escolha a função.");
    if (tipo === "funcao_em_datas" && datas.length === 0) return setAlerta("Escolha pelo menos uma data.");
    if (tipo === "limite_participacoes") {
      const p = Number(preferido);
      const m = maximo === "" ? null : Number(maximo);
      if (!Number.isInteger(p) || p < 0 || p > 10) return setAlerta("Informe o limite preferido (de 0 a 10).");
      if (m !== null && (!Number.isInteger(m) || m < p || m > 10)) return setAlerta("O limite máximo não pode ser menor que o preferido.");
      setLista((l) => [...l, { tipo, pessoa, limitePreferido: p, limiteMaximo: m }]);
    } else if (tipo === "funcao_proibida") {
      setLista((l) => [...l, { tipo, pessoa, funcao }]);
    } else {
      setLista((l) => [...l, { tipo, pessoa, funcao, datas: [...datas].sort() }]);
    }
    setAlerta("");
    setPessoa("");
    setFuncao("");
    setDatas([]);
    setMaximo("");
  }

  const descricao = (r: RestricaoForm) =>
    r.tipo === "funcao_proibida"
      ? `${nomePessoa(r.pessoa)} não pode exercer ${nomeFuncao(r.funcao)} neste mês.`
      : r.tipo === "funcao_em_datas"
        ? `${nomePessoa(r.pessoa)} só pode exercer ${nomeFuncao(r.funcao)} em ${r.datas.map(formatarDataConsulta).join("; ")}.`
        : `${nomePessoa(r.pessoa)}: limite de ${r.limitePreferido} ${r.limitePreferido === 1 ? "participação" : "participações"}${r.limiteMaximo !== null ? `, aceitando até ${r.limiteMaximo} se necessário` : ""}.`;

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 font-titulo text-lg font-extrabold text-tinta">4. Restrições do mês (opcional)</legend>
      <p className="text-base text-tinta-suave">
        Vale somente para este mês{mes ? ` (${rotuloDoMes(mes)})` : ""}: não são reaproveitadas em outros meses.
      </p>
      <input type="hidden" name="restricoes" value={JSON.stringify(lista)} />

      {lista.length > 0 && (
        <ul className="flex flex-col gap-2">
          {lista.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-3 rounded-cartao border border-borda bg-superficie p-3">
              <span className="min-w-0 text-base text-tinta">{descricao(r)}</span>
              <button type="button" onClick={() => setLista((l) => l.filter((_, j) => j !== i))}
                      aria-label={`Remover a restrição: ${descricao(r)}`}
                      className={BOTAO_DA_LINHA}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-4 rounded-cartao border border-borda bg-superficie p-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="restricao-tipo" className={CLASSES_ROTULO}>Tipo de restrição</label>
          <select id="restricao-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as RestricaoForm["tipo"])} className={CLASSES_CAMPO}>
            <option value="funcao_proibida">Não pode exercer uma função no mês</option>
            <option value="funcao_em_datas">Só pode exercer uma função em datas específicas</option>
            <option value="limite_participacoes">Limite de participações diferente do padrão</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="restricao-pessoa" className={CLASSES_ROTULO}>Pessoa</label>
          <select id="restricao-pessoa" value={pessoa} onChange={(e) => setPessoa(e.target.value)} className={CLASSES_CAMPO}>
            <option value="">Escolha uma pessoa</option>
            {pessoas.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        {tipo !== "limite_participacoes" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="restricao-funcao" className={CLASSES_ROTULO}>Função</label>
            <select id="restricao-funcao" value={funcao} onChange={(e) => setFuncao(e.target.value)} className={CLASSES_CAMPO}>
              <option value="">Escolha uma função</option>
              {funcoes.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </div>
        )}
        {tipo === "funcao_em_datas" && (
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className={`${CLASSES_ROTULO} mb-1.5`}>Datas permitidas</legend>
            {datasDoMes.length === 0 && <p className="text-base text-tinta-suave">Escolha as datas na etapa 1 para ver as datas do mês.</p>}
            {datasDoMes.map((d) => (
              <Opcao key={d} id={`restricao-data-${d}`} tipo="caixa" checked={datas.includes(d)} rotulo={formatarDataConsulta(d)}
                     onChange={(e) => setDatas((atual) => (e.target.checked ? [...atual, d] : atual.filter((x) => x !== d)))} />
            ))}
          </fieldset>
        )}
        {tipo === "limite_participacoes" && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="restricao-limite-preferido" className={CLASSES_ROTULO}>Limite preferido de participações</label>
              <input id="restricao-limite-preferido" type="number" min={0} max={10} value={preferido} onChange={(e) => setPreferido(e.target.value)} className={CLASSES_CAMPO} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="restricao-limite-maximo" className={CLASSES_ROTULO}>Máximo aceito, se necessário (opcional)</label>
              <input id="restricao-limite-maximo" type="number" min={0} max={10} value={maximo} onChange={(e) => setMaximo(e.target.value)} className={CLASSES_CAMPO} />
            </div>
          </>
        )}
        <MensagemErro texto={alerta} />
        <button type="button" onClick={adicionar} className={`${classesBotao("secundario")} sm:w-fit sm:self-start sm:px-8`}>
          Adicionar restrição
        </button>
      </div>
    </fieldset>
  );
}
