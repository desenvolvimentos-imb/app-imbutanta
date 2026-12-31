"use client";
// Montar o mês (037): quem ministra em cada data (o padrão é o app escolher) e o que vale só neste mês. Um botão só; o resultado é a própria tabela.
import { useActionState, useState } from "react";
import { montarMes } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { classesCartao } from "@/components/base/Cartao";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";
import { AcoesDoFormulario, FormularioEmSecoes } from "@/components/padroes/FormularioEmSecoes";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import type { EstadoMontagem } from "@/lib/louvor/estado";
import { dataCurta } from "@/lib/louvor/mes";
import { datasJuntas } from "@/lib/louvor/mes-na-tela";
import { normalizarNome, ROTULO_MINISTRO } from "@/lib/louvor/modelo-escala";
import type { MinistroForm, RestricaoForm } from "@/lib/louvor/validacao";

type Pessoa = { id: string; nome: string; funcoes: string[] };
type Props = {
  ministerioId: string; consultaId: string;
  datas: string[]; publicadas: string[]; rascunhos: string[]; semCulto: string[]; horario: string;
  pessoas: Pessoa[]; funcoes: { id: string; nome: string }[];
  ministrosAntes: MinistroForm[]; combinadosAntes: RestricaoForm[];
};

const comDia = (data: string) => `${new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" }).format(new Date(`${data}T12:00:00Z`)).replace(".", "")} ${dataCurta(data)}`;

export function MontarMes(p: Props) {
  const [estado, acao] = useActionState<EstadoMontagem, FormData>(montarMes, {});
  const [porData, setPorData] = useState<Record<string, string>>(
    () => Object.fromEntries(p.ministrosAntes.filter((m) => m.data && p.datas.includes(m.data)).map((m) => [m.data!, m.pessoa])));
  const [semData, setSemData] = useState<string[]>(() => p.ministrosAntes.filter((m) => !m.data).map((m) => m.pessoa));
  const [soNomes, setSoNomes] = useState(semData.length > 0);
  const [combinados, setCombinados] = useState<RestricaoForm[]>(p.combinadosAntes);
  const [adicionando, setAdicionando] = useState(false);
  const [fora, setFora] = useState<string[]>([]);

  const datas = p.datas.filter((d) => !fora.includes(d));
  const funcaoMinistro = p.funcoes.find((f) => normalizarNome(f.nome) === normalizarNome(ROTULO_MINISTRO))?.id;
  const ministram = p.pessoas.filter((x) => funcaoMinistro && x.funcoes.includes(funcaoMinistro));
  const ministros: MinistroForm[] = soNomes
    ? semData.map((pessoa) => ({ pessoa, data: null }))
    : datas.filter((d) => porData[d]).map((data) => ({ pessoa: porData[data], data }));
  const aRefazer = [...new Set([...p.rascunhos, ...(estado.rascunhos ?? [])])].filter((d) => datas.includes(d));
  const frase = (r: RestricaoForm) => fraseDoCombinado(r, p.pessoas, p.funcoes);

  if (p.datas.length === 0) return <MensagemInfo texto="Todas as escalas deste mês já foram publicadas. Para mudar alguém, toque no nome na tabela do mês." />;
  return (
    <>
      <form action={acao} className="flex flex-col gap-5">
        <input type="hidden" name="ministerio" value={p.ministerioId} />
        <input type="hidden" name="consulta" value={p.consultaId} />
        <input type="hidden" name="ministros" value={JSON.stringify(ministros)} />
        <input type="hidden" name="restricoes" value={JSON.stringify(combinados)} />
        <input type="hidden" name="rascunhos_vistos" value={aRefazer.join(",")} />
        {datas.map((d) => <input key={d} type="hidden" name="datas" value={d} />)}

        <FormularioEmSecoes>
        <section aria-labelledby="titulo-ministra" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
          <h2 id="titulo-ministra" className="text-[19px] leading-snug">Quem ministra</h2>
          {soNomes ? (
            <>
              <p className="text-base text-tinta-suave">Marque quem ministra no mês. O app escolhe a data de cada pessoa.</p>
              <div className="flex flex-col gap-2">
                {ministram.map((x) => (
                  <Opcao key={x.id} id={`ministro-${x.id}`} tipo="caixa" rotulo={x.nome} checked={semData.includes(x.id)}
                         onChange={(e) => setSemData((l) => (e.target.checked ? [...l, x.id] : l.filter((i) => i !== x.id)))} />
                ))}
              </div>
              <button type="button" onClick={() => setSoNomes(false)} className={`${classesBotao("link")} self-start`}>Escolher por data</button>
            </>
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {datas.map((d) => (
                  <li key={d} className="flex items-center gap-3">
                    <label htmlFor={`ministro-${d}`} className="w-24 shrink-0 text-base font-bold">{comDia(d)}</label>
                    <select id={`ministro-${d}`} value={porData[d] ?? ""} onChange={(e) => setPorData((m) => ({ ...m, [d]: e.target.value }))} className={`${CLASSES_CAMPO} min-w-0 flex-1`}>
                      <option value="">O app escolhe</option>
                      {ministram.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                    </select>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => setSoNomes(true)} className={`${classesBotao("link")} self-start`}>Tenho só os nomes, sem as datas</button>
            </>
          )}
        </section>

        <section aria-labelledby="titulo-combinados" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
          <h2 id="titulo-combinados" className="text-[19px] leading-snug">Só neste mês</h2>
          {combinados.length === 0 && <p className="text-base text-tinta-suave">Nada combinado. Use para dizer, por exemplo, que alguém serve só uma vez.</p>}
          {combinados.length > 0 && (
            <ul className="flex flex-col divide-y divide-linha-suave">
              {combinados.map((r, i) => (
                <li key={frase(r)} className="flex items-center gap-2 py-1">
                  <span className="min-w-0 flex-1 break-words text-base">{frase(r)}</span>
                  <button type="button" onClick={() => setCombinados((l) => l.filter((_, j) => j !== i))} aria-label={`Tirar: ${frase(r)}`}
                          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-fundo focus-visible:outline-3 focus-visible:outline-marca">
                    <Icone nome="fechar" tamanho={20} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => setAdicionando(true)} className={`${classesBotao("secundario")} lg:w-auto lg:self-start`}>Adicionar combinado</button>
        </section>
        </FormularioEmSecoes>

        <details>
          <summary className="min-h-11 cursor-pointer text-base font-bold leading-11 text-marca focus-visible:outline-3 focus-visible:outline-marca">
            {datas.length === 1 ? "1 data" : `${datas.length} datas`}: {datasJuntas(datas)}. Mudar
          </summary>
          <div className="flex flex-col gap-2 pt-2">
            {p.datas.map((d) => (
              <Opcao key={d} id={`data-${d}`} tipo="caixa" rotulo={comDia(d)} checked={!fora.includes(d)}
                     onChange={(e) => setFora((l) => (e.target.checked ? l.filter((x) => x !== d) : [...l, d]))} />
            ))}
          </div>
        </details>
        {p.semCulto.some((d) => datas.includes(d)) ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="horario" className={CLASSES_ROTULO}>Horário de {datasJuntas(p.semCulto.filter((d) => datas.includes(d)))} (sem um culto só na agenda)</label>
            <input id="horario" name="horario" type="time" required defaultValue={p.horario} className={`${CLASSES_CAMPO} sm:w-40`} />
          </div>
        ) : <input type="hidden" name="horario" value={p.horario} />}

        {p.publicadas.length > 0 && <MensagemInfo texto={`${datasJuntas(p.publicadas)}: já publicada, fica como está.`} />}
        {aRefazer.length > 0 && <MensagemInfo texto={`${datasJuntas(aRefazer)}: já há rascunho. Montar de novo refaz e apaga as trocas feitas à mão.`} />}
        <MensagemErro texto={estado.erro} />
        {estado.erros && estado.erros.length > 0 && <MensagemErro texto={estado.erros.join(" ")} />}
        <AcoesDoFormulario>
          <BotaoEnviar tamanho="formulario" disabled={datas.length === 0} textoEnviando="Montando...">{aRefazer.length > 0 ? "Montar de novo" : "Montar escala"}</BotaoEnviar>
        </AcoesDoFormulario>
      </form>
      <FolhaDeAcoes aberta={adicionando} titulo="Combinado só deste mês" aoFechar={() => setAdicionando(false)}>
        <NovoCombinado pessoas={p.pessoas} funcoes={p.funcoes} datas={p.datas}
          aoAdicionar={(r) => { setCombinados((l) => [...l.filter((x) => frase(x) !== frase(r) && !(x.tipo === "limite_participacoes" && r.tipo === x.tipo && x.pessoa === r.pessoa)), r]); setAdicionando(false); }} />
      </FolhaDeAcoes>
    </>
  );
}

const vezes = (n: number) => (n === 1 ? "1 vez" : `${n} vezes`);

function fraseDoCombinado(r: RestricaoForm, pessoas: Pessoa[], funcoes: { id: string; nome: string }[]): string {
  const nome = pessoas.find((x) => x.id === r.pessoa)?.nome ?? "Pessoa fora da equipe";
  if (r.tipo === "limite_participacoes") {
    if (r.limitePreferido === 0 && r.limiteMaximo === 0) return `${nome} não serve`;
    return `${nome} serve ${vezes(r.limitePreferido)}${r.limiteMaximo !== null && r.limiteMaximo > r.limitePreferido ? `, no máximo ${r.limiteMaximo}` : r.limiteMaximo === null ? ", ou mais se faltar gente" : ""}`;
  }
  const funcao = funcoes.find((f) => f.id === r.funcao)?.nome ?? "função";
  const faz = normalizarNome(funcao) === normalizarNome(ROTULO_MINISTRO) ? "ministra" : `serve em ${funcao}`;
  return r.tipo === "funcao_proibida" ? `${nome} não ${faz}` : `${nome} só ${faz} em ${datasJuntas(r.datas)}`;
}

function NovoCombinado({ pessoas, funcoes, datas, aoAdicionar }: { pessoas: Pessoa[]; funcoes: Props["funcoes"]; datas: string[]; aoAdicionar: (r: RestricaoForm) => void }) {
  const [tipo, setTipo] = useState<RestricaoForm["tipo"]>("limite_participacoes");
  const [pessoa, setPessoa] = useState("");
  const [funcao, setFuncao] = useState("");
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const [quantas, setQuantas] = useState(1);
  const [maximo, setMaximo] = useState(1);
  const dela = pessoas.find((x) => x.id === pessoa)?.funcoes ?? [];
  const pronto = pessoa !== "" && (tipo === "limite_participacoes" || (funcao !== "" && (tipo === "funcao_proibida" || escolhidas.length > 0)));

  function adicionar() {
    if (tipo === "limite_participacoes") aoAdicionar({ tipo, pessoa, limitePreferido: quantas, limiteMaximo: Math.max(quantas, maximo) });
    else if (tipo === "funcao_proibida") aoAdicionar({ tipo, pessoa, funcao });
    else aoAdicionar({ tipo, pessoa, funcao, datas: [...escolhidas].sort() });
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="combinado-pessoa" className={CLASSES_ROTULO}>Pessoa</label>
        <select id="combinado-pessoa" value={pessoa} onChange={(e) => { setPessoa(e.target.value); setFuncao(""); }} className={CLASSES_CAMPO}>
          <option value="">Escolha uma pessoa</option>
          {pessoas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="combinado-tipo" className={CLASSES_ROTULO}>O que foi combinado</label>
        <select id="combinado-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as RestricaoForm["tipo"])} className={CLASSES_CAMPO}>
          <option value="limite_participacoes">Quantas vezes serve</option>
          <option value="funcao_proibida">Não faz uma função</option>
          <option value="funcao_em_datas">Faz uma função só em algumas datas</option>
        </select>
      </div>
      {tipo === "limite_participacoes" ? (
        <div className="grid grid-cols-2 gap-3">
          <SelecaoDeNumero id="combinado-quantas" rotulo="Vezes no mês" valor={quantas} minimo={0} aoMudar={setQuantas} />
          <SelecaoDeNumero id="combinado-maximo" rotulo="No máximo, se faltar gente" valor={Math.max(quantas, maximo)} minimo={quantas} aoMudar={setMaximo} />
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="combinado-funcao" className={CLASSES_ROTULO}>Função</label>
          <select id="combinado-funcao" value={funcao} onChange={(e) => setFuncao(e.target.value)} className={CLASSES_CAMPO} disabled={!pessoa}>
            <option value="">{pessoa ? "Escolha uma função" : "Escolha a pessoa primeiro"}</option>
            {funcoes.filter((f) => dela.includes(f.id)).map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </div>
      )}
      {tipo === "funcao_em_datas" && (
        <fieldset className="flex flex-col gap-2">
          <legend className={`${CLASSES_ROTULO} mb-1.5`}>Datas</legend>
          {datas.map((d) => (
            <Opcao key={d} id={`combinado-${d}`} tipo="caixa" rotulo={comDia(d)} checked={escolhidas.includes(d)}
                   onChange={(e) => setEscolhidas((l) => (e.target.checked ? [...l, d] : l.filter((x) => x !== d)))} />
          ))}
        </fieldset>
      )}
      <button type="button" disabled={!pronto} onClick={adicionar} className={classesBotao("primario", "formulario")}>Adicionar</button>
    </div>
  );
}

function SelecaoDeNumero({ id, rotulo, valor, minimo, aoMudar }: { id: string; rotulo: string; valor: number; minimo: number; aoMudar: (n: number) => void }) {
  return (
    <div className="flex flex-col justify-end gap-1.5">
      <label htmlFor={id} className={CLASSES_ROTULO}>{rotulo}</label>
      <select id={id} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} className={CLASSES_CAMPO}>
        {[0, 1, 2, 3, 4, 5].filter((n) => n >= minimo).map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </div>
  );
}
