"use client";
// "Combinados com pessoas" (037): quem pode fazer duas funções, quem só serve com outra pessoa e as famílias, numa lista só. Os mesmos cadastros também
// aparecem no painel de cada pessoa, na Equipe.
import { useActionState, useState } from "react";
import {
  removerDependencia, removerExcecao, removerGrupo, salvarDependencia, salvarExcecao, salvarGrupo,
} from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro } from "@/components/MensagemErro";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { DadosApoio } from "@/lib/louvor/dados";

type Acao = (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
type Combinado = { chave: string; frase: string; tirar: Acao; campos: Record<string, string> };

const emTexto = (nomes: string[]) => (nomes.length <= 1 ? nomes.join("") : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`);

export function CombinadosComPessoas({ ministerioId, apoio }: { ministerioId: string; apoio: DadosApoio }) {
  const [aberta, setAberta] = useState<Combinado | "novo" | null>(null);
  const fechar = () => setAberta(null);
  const nome = (id: string) => apoio.participantes.find((p) => p.id === id)?.nome ?? "Alguém fora da equipe";
  const funcao = (id: string) => apoio.funcoes.find((f) => f.id === id)?.nome ?? "função desativada";
  const combinados: Combinado[] = [
    ...apoio.excecoes.map((e) => ({
      chave: e.id, frase: `${nome(e.perfil_id)} pode fazer ${funcao(e.funcao_a)} e ${funcao(e.funcao_b)} no mesmo culto`, tirar: removerExcecao, campos: { excecao: e.id },
    })),
    ...apoio.dependencias.map((d) => ({
      chave: `${d.dependente_id}-${d.requerida_id}`, frase: `${nome(d.dependente_id)} só serve quando ${nome(d.requerida_id)} servir`, tirar: removerDependencia,
      campos: { dependente: d.dependente_id, requerida: d.requerida_id },
    })),
    ...apoio.grupos.map((g) => ({ chave: g.id, frase: `Família: ${emTexto(g.integrantes.map(nome)) || g.nome}`, tirar: removerGrupo, campos: { grupo: g.id } })),
  ];
  return (
    <>
      {combinados.length === 0 && <p className="text-base text-tinta-suave">Nenhum combinado. Use para dizer, por exemplo, que alguém só serve junto com outra pessoa.</p>}
      {combinados.length > 0 && (
        <ul className="flex flex-col divide-y divide-linha-suave">
          {combinados.map((c) => (
            <li key={c.chave} className="flex items-center gap-2 py-1">
              <span className="min-w-0 flex-1 break-words text-base">{c.frase}</span>
              <button type="button" onClick={() => setAberta(c)} aria-label={`Tirar: ${c.frase}`}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-fundo focus-visible:outline-3 focus-visible:outline-marca">
                <Icone nome="fechar" tamanho={20} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => setAberta("novo")} className={`${classesBotao("secundario")} lg:w-auto lg:self-start`}>Adicionar combinado</button>
      <FolhaDeAcoes aberta={aberta !== null} titulo={aberta === "novo" ? "Novo combinado" : "Tirar este combinado?"} aoFechar={fechar}>
        {aberta === "novo" && <Novo ministerioId={ministerioId} apoio={apoio} aoSalvar={fechar} />}
        {aberta && aberta !== "novo" && <Tirar key={aberta.chave} ministerioId={ministerioId} combinado={aberta} aoTirar={fechar} />}
      </FolhaDeAcoes>
    </>
  );
}

function useAcaoQueFecha(acao: Acao, aoSalvar: () => void) {
  return useActionState<EstadoForm, FormData>(async (anterior, formData) => {
    const r = await acao(anterior, formData);
    if (!r.erro) aoSalvar();
    return r;
  }, {});
}

function Tirar({ ministerioId, combinado, aoTirar }: { ministerioId: string; combinado: Combinado; aoTirar: () => void }) {
  const [estado, acao] = useAcaoQueFecha(combinado.tirar, aoTirar);
  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="ministerio" value={ministerioId} />
      {Object.entries(combinado.campos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <p className="break-words text-base">{combinado.frase}.</p>
      <MensagemErro texto={estado.erro} />
      <BotaoEnviar variante="perigo" textoEnviando="Tirando...">Tirar combinado</BotaoEnviar>
    </form>
  );
}

const TIPOS = {
  excecao: { rotulo: "Pode fazer duas funções no mesmo culto", acao: salvarExcecao },
  dependencia: { rotulo: "Só serve quando outra pessoa servir", acao: salvarDependencia },
  familia: { rotulo: "É da mesma família", acao: salvarGrupo },
};

function Novo({ ministerioId, apoio, aoSalvar }: { ministerioId: string; apoio: DadosApoio; aoSalvar: () => void }) {
  const [tipo, setTipo] = useState<keyof typeof TIPOS>("excecao");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="combinado-tipo" className={CLASSES_ROTULO}>O que foi combinado</label>
        <select id="combinado-tipo" value={tipo} onChange={(e) => setTipo(e.target.value as keyof typeof TIPOS)} className={CLASSES_CAMPO}>
          {Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t.rotulo}</option>)}
        </select>
      </div>
      <Campos key={tipo} tipo={tipo} ministerioId={ministerioId} apoio={apoio} aoSalvar={aoSalvar} />
    </div>
  );
}

function Campos({ tipo, ministerioId, apoio, aoSalvar }: { tipo: keyof typeof TIPOS; ministerioId: string; apoio: DadosApoio; aoSalvar: () => void }) {
  const [estado, acao] = useAcaoQueFecha(TIPOS[tipo].acao, aoSalvar);
  const [pessoa, setPessoa] = useState("");
  const [outra, setOutra] = useState("");
  const [funcoes, setFuncoes] = useState(["", ""]);
  const [familia, setFamilia] = useState<string[]>([]);
  const aptidoes = apoio.participantes.find((p) => p.id === pessoa)?.aptidoes ?? [];
  const pessoas = apoio.participantes.map((p) => ({ valor: p.id, rotulo: p.nome }));
  // O nome do grupo só identifica a família no cadastro da pessoa; aqui basta escolher quem é.
  const sobrenome = apoio.participantes.find((p) => p.id === familia[0])?.nome.split(" ").slice(-1)[0] ?? "";
  let nomeDaFamilia = `Família ${sobrenome}`.trim();
  for (let q = 2; apoio.grupos.some((g) => g.nome === nomeDaFamilia); q++) nomeDaFamilia = `Família ${sobrenome} ${q}`;
  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="ministerio" value={ministerioId} />
      {tipo === "excecao" && (
        <>
          <Lista nome="pessoa" rotulo="Pessoa" valor={pessoa} aoMudar={(v) => { setPessoa(v); setFuncoes(["", ""]); }} vazio="Escolha uma pessoa" opcoes={pessoas} />
          {pessoa !== "" && aptidoes.length < 2 && <p className="text-base text-tinta-suave">Esta pessoa tem só uma função. Marque as outras no painel dela, na Equipe.</p>}
          {["funcao_a", "funcao_b"].map((campo, i) => (
            <Lista key={campo} nome={campo} rotulo={i === 0 ? "Uma função" : "E outra"} valor={funcoes[i]} aoMudar={(v) => setFuncoes((f) => f.map((x, j) => (j === i ? v : x)))}
                   vazio={pessoa ? "Escolha uma função" : "Escolha a pessoa primeiro"} opcoes={aptidoes.map((a) => ({ valor: a.funcao_id, rotulo: a.funcao }))} />
          ))}
        </>
      )}
      {tipo === "dependencia" && (
        <>
          <Lista nome="dependente" rotulo="Pessoa" valor={pessoa} aoMudar={setPessoa} vazio="Escolha uma pessoa" opcoes={pessoas} />
          <Lista nome="requerida" rotulo="Só serve quando servir" valor={outra} aoMudar={setOutra} vazio="Escolha a outra pessoa" opcoes={pessoas.filter((p) => p.valor !== pessoa)} />
        </>
      )}
      {tipo === "familia" && (
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className={`${CLASSES_ROTULO} mb-1.5`}>Quem é da família (duas pessoas ou mais)</legend>
          <input type="hidden" name="nome" value={nomeDaFamilia} />
          {apoio.participantes.filter((p) => !apoio.grupos.some((g) => g.integrantes.includes(p.id))).map((p) => (
            <Opcao key={p.id} id={`familia-${p.id}`} tipo="caixa" name="integrantes" value={p.id} rotulo={p.nome} checked={familia.includes(p.id)}
                   onChange={(e) => setFamilia((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))} />
          ))}
        </fieldset>
      )}
      <MensagemErro texto={estado.erro} />
      <BotaoEnviar tamanho="formulario">Salvar</BotaoEnviar>
    </form>
  );
}

function Lista({ nome, rotulo, valor, aoMudar, vazio, opcoes }: {
  nome: string; rotulo: string; valor: string; aoMudar: (v: string) => void; vazio: string; opcoes: { valor: string; rotulo: string }[];
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`combinado-${nome}`} className={CLASSES_ROTULO}>{rotulo}</label>
      <select id={`combinado-${nome}`} name={nome} value={valor} onChange={(e) => aoMudar(e.target.value)} className={CLASSES_CAMPO}>
        <option value="">{vazio}</option>
        {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    </div>
  );
}
