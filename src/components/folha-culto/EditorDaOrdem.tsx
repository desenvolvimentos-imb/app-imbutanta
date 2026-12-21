"use client";

import { useId, useRef, useState, useTransition } from "react";
import { salvarOrdem, type ResultadoDaOrdem } from "@/app/(app)/agenda/[ocorrenciaId]/folha/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { mensagemDoErroDaFolha } from "@/lib/folha-culto/erros";
import { contarCaracteres, LIMITES_DA_ORDEM as limites } from "@/lib/folha-culto/limites";
import type { OrdemParaCopiar } from "@/lib/folha-culto/tipos";
import { validarOrdem, type MomentoEmEdicao } from "@/lib/folha-culto/validacao";
import { SeletorDeResponsavel } from "./SeletorDeResponsavel";
import { CopiarOrdem } from "./CopiarOrdem";
import { PublicarOrdem } from "./PublicarOrdem";

type Pessoa = { id: string; nome: string };
type Props = {
  ocorrencia: string;
  versao: number;
  publicada: boolean;
  gravados: MomentoEmEdicao[];
  pessoas: Pessoa[];
  vinculosAnteriores: Record<string, Pessoa>;
  origens: OrdemParaCopiar[];
};

export type EnviarOrdem = (
  acao: () => Promise<ResultadoDaOrdem>,
  receber?: (resultado: ResultadoDaOrdem) => void,
) => void;

const vazio: MomentoEmEdicao = {
  titulo: "", duracao_minutos: null, observacao: "", responsavel_perfil_id: null, responsavel_texto: null,
};

export function EditorDaOrdem(props: Props) {
  const [aberto, abrir] = useState(false);
  const id = useId();
  return (
    <section aria-label="Administração da ordem" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button className={classesBotao("secundario") + " sm:w-auto"} type="button" aria-expanded={aberto}
          aria-controls={id} onClick={() => abrir(!aberto)}>
          {aberto ? "Fechar edição" : "Editar ordem"}
        </button>
        {props.publicada && <Etiqueta>Publicada</Etiqueta>}
        {props.versao === 0 && <Etiqueta tom="atencao">Em edição — as pessoas escaladas não veem</Etiqueta>}
      </div>
      <div id={id} hidden={!aberto}>
        {/* Publicar muda a versão, mas o rascunho só precisa ser reiniciado quando os momentos gravados mudam. */}
        <RascunhoDaOrdem key={JSON.stringify(props.gravados)} {...props} />
      </div>
    </section>
  );
}

function RascunhoDaOrdem({ ocorrencia, versao, publicada, gravados, pessoas, vinculosAnteriores, origens }: Props) {
  const [linhas, definirLinhas] = useState(() => gravados.map((momento, indice) => ({ chave: indice, momento })));
  const proximaChave = useRef(gravados.length);
  const [removendo, definirRemovendo] = useState<number | null>(null);
  const [erro, definirErro] = useState("");
  const [pendente, iniciar] = useTransition();
  const alterada = JSON.stringify(linhas.map(({ momento }) => momento)) !== JSON.stringify(gravados);

  const enviar: EnviarOrdem = (acao, receber) => {
    definirErro("");
    iniciar(async () => {
      try {
        const resultado = await acao();
        if (!resultado.ok) definirErro(resultado.mensagem);
        receber?.(resultado);
      } catch {
        definirErro("Não foi possível concluir a ação. Tente de novo.");
      }
    });
  };

  function alterar(chave: number, campos: Partial<MomentoEmEdicao>) {
    definirLinhas((atuais) => atuais.map((linha) => linha.chave === chave
      ? { ...linha, momento: { ...linha.momento, ...campos } }
      : linha));
  }

  function mover(indice: number, deslocamento: number) {
    definirLinhas((atuais) => {
      const ordem = [...atuais];
      const destino = indice + deslocamento;
      [ordem[indice], ordem[destino]] = [ordem[destino], ordem[indice]];
      return ordem;
    });
  }

  function salvar() {
    const momentos = linhas.map(({ momento }) => ({
      ...momento, responsavel_texto: momento.responsavel_texto?.trim() || null,
    }));
    const codigo = validarOrdem(momentos, pessoas.map(({ id }) => id), gravados);
    if (codigo) {
      definirErro(mensagemDoErroDaFolha(codigo));
      return;
    }
    enviar(() => salvarOrdem(ocorrencia, versao, momentos));
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-controle border border-linha-suave bg-superficie p-3 sm:p-5">
      {publicada && (
        <p className="rounded-controle border border-linha-suave bg-fundo p-3 font-semibold">
          Esta ordem está publicada: salvar já vale para todos
        </p>
      )}
      <p className="text-sm text-tinta-suave">
        O responsável aparece para quem está escalado neste culto. Digite só o nome, sem telefone, e-mail nem dados sensíveis.
      </p>
      <fieldset disabled={pendente} className="flex min-w-0 flex-col gap-4">
        <legend className="sr-only">Editar os momentos da ordem</legend>
        {linhas.map(({ chave, momento }, indice) => (
          <fieldset key={chave} className="grid min-w-0 content-start gap-3 rounded-controle border border-linha-suave p-3 sm:p-4">
            <legend className="px-1 font-semibold">Momento {indice + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
              <label className={CLASSES_ROTULO}>
                Título
                <input className={CLASSES_CAMPO} value={momento.titulo} required
                  onChange={(evento) => {
                    if (contarCaracteres(evento.target.value) <= limites.titulo) alterar(chave, { titulo: evento.target.value });
                  }} />
                <span className="block text-sm font-normal text-tinta-suave">{contarCaracteres(momento.titulo)}/{limites.titulo} caracteres</span>
              </label>
              <label className={CLASSES_ROTULO}>
                Duração (min)
                <input className={CLASSES_CAMPO} type="number" min={limites.duracaoMinima} max={limites.duracaoMaxima} step={1}
                  value={momento.duracao_minutos ?? ""}
                  onChange={(evento) => alterar(chave, { duracao_minutos: evento.target.value === "" ? null : evento.target.valueAsNumber })} />
              </label>
            </div>
            <SeletorDeResponsavel valor={momento} pessoas={pessoas}
              vinculoAnterior={momento.id ? vinculosAnteriores[momento.id] : undefined}
              alterar={(responsavel) => alterar(chave, responsavel)} />
            <label className={CLASSES_ROTULO}>
              Observação
              <textarea className={CLASSES_CAMPO + " py-2"} rows={2} value={momento.observacao}
                onChange={(evento) => {
                  if (contarCaracteres(evento.target.value) <= limites.observacao) alterar(chave, { observacao: evento.target.value });
                }} />
              <span className="block text-sm font-normal text-tinta-suave">{contarCaracteres(momento.observacao)}/{limites.observacao} caracteres</span>
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="button" className={classesBotao("link")} aria-label={`Mover para cima: momento ${indice + 1}`}
                disabled={indice === 0} onClick={() => mover(indice, -1)}>Mover para cima</button>
              <button type="button" className={classesBotao("link")} aria-label={`Mover para baixo: momento ${indice + 1}`}
                disabled={indice === linhas.length - 1} onClick={() => mover(indice, 1)}>Mover para baixo</button>
              <button type="button" className={classesBotao("link")} onClick={() => definirRemovendo(chave)}>Remover</button>
            </div>
            {removendo === chave && (
              <div className="flex flex-wrap items-center gap-3">
                <p>Remover este momento?</p>
                <button type="button" className={classesBotao("link")} onClick={() => {
                  definirLinhas((atuais) => atuais.filter((linha) => linha.chave !== chave));
                  definirRemovendo(null);
                }}>Confirmar remoção</button>
                <button type="button" className={classesBotao("link")} onClick={() => definirRemovendo(null)}>Cancelar</button>
              </div>
            )}
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={classesBotao("secundario") + " sm:w-auto"}
            disabled={linhas.length >= limites.momentos} onClick={() => {
              const chave = proximaChave.current++;
              definirLinhas((atuais) => [...atuais, { chave, momento: { ...vazio } }]);
            }}>Adicionar momento</button>
          <span className="text-sm text-tinta-suave">{linhas.length}/{limites.momentos} momentos</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <BotaoEnviar type="button" className="sm:w-auto" onClick={salvar}>Salvar</BotaoEnviar>
          <PublicarOrdem ocorrencia={ocorrencia} versao={versao} publicada={publicada}
            temMomentos={gravados.length > 0} alterada={alterada} enviar={enviar} />
        </div>
        <CopiarOrdem ocorrencia={ocorrencia} versao={versao} origens={origens} enviar={enviar}
          temRascunhoNovo={gravados.length === 0 && linhas.length > 0} />
      </fieldset>
      {pendente && <p role="status" className="text-sm text-tinta-suave">Gravando a ordem…</p>}
      {erro && <p role="alert" className="font-semibold text-erro">{erro}</p>}
    </div>
  );
}
