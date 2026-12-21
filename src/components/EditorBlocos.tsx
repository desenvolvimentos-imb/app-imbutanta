"use client";
// A lista de blocos do editor de estudos: cada bloco num cartão numerado, com Subir, Descer (desabilitados no primeiro e no
// último) e Remover (com confirmação), e os botões "Adicionar …" abaixo. O que muda de um tipo de bloco para outro (como
// editar e como se chama) fica no REGISTRO `TIPOS_DE_BLOCO`: vídeo e fotos entram acrescentando uma linha, sem mexer aqui.
import { useState, type ReactNode } from "react";
import { BlocoFotosEditor } from "@/components/BlocoFotosEditor";
import { BlocoTextoEditor } from "@/components/BlocoTextoEditor";
import { BlocoVideoEditor } from "@/components/BlocoVideoEditor";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_DICA } from "@/components/estilos-campo";
import {
  adicionarBloco,
  editarAnotacoes,
  editarTexto,
  moverBloco,
  removerBloco,
  type BlocoEditor,
  type EstadoEditor,
  type TipoDeBloco,
} from "@/lib/estudos/editor";
import type { ImagemLocal } from "@/lib/estudos/salvar-cliente";

/** Aplica uma mudança PURA ao estado do editor (as funções de `editor.ts`). */
export type Aplicar = (mudanca: (estado: EstadoEditor) => EstadoEditor) => void;

/** O que os blocos e a capa precisam saber das imagens: as novas (ainda só no navegador), quantas fotos ainda cabem e o aviso de "preparando". */
export type ImagensDoEditor = {
  /** Guarda uma imagem nova (preparada no navegador) até o Salvar. */
  registrar: (imagemId: string, imagem: ImagemLocal) => void;
  /** Esquece uma imagem nova que saiu do estudo. */
  esquecer: (imagemId: string) => void;
  /** Fotos que ainda cabem no estudo (o limite conta a capa). */
  vagas: number;
  aoPreparar: (preparando: boolean) => void;
};

type PropsDoBloco = { bloco: BlocoEditor; numero: number; aplicar: Aplicar; imagens: ImagensDoEditor; erro?: string };

type DefinicaoDeBloco = {
  tipo: TipoDeBloco;
  /** Como o bloco é chamado ("texto", "vídeo", "fotos"). */
  nome: string;
  /** Texto do botão que adiciona. */
  botaoAdicionar: string;
  renderizar: (p: PropsDoBloco) => ReactNode;
};

const BOTAO_PEQUENO =
  "inline-flex min-h-11 items-center justify-center rounded-controle border border-borda-controle bg-superficie px-3 text-base font-bold text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-60";

/** Bloco que a tela ainda não sabe editar: fica como está (nada se perde ao salvar) e pode subir, descer ou sair. */
function BlocoSemEdicao({ bloco }: PropsDoBloco) {
  const detalhe =
    bloco.tipo === "video" ? `Vídeo: ${bloco.titulo || bloco.videoId}` : bloco.tipo === "fotos" ? `${bloco.fotos.length} foto(s)` : "";
  return (
    <p className="text-base text-tinta-suave">
      {detalhe} <span className={CLASSES_DICA}>(a edição deste tipo de bloco ainda não está disponível aqui; ele é mantido como está)</span>
    </p>
  );
}

export const TIPOS_DE_BLOCO: DefinicaoDeBloco[] = [
  {
    tipo: "texto",
    nome: "texto",
    botaoAdicionar: "Adicionar texto",
    renderizar: ({ bloco, numero, aplicar, erro }) =>
      bloco.tipo === "texto" ? (
        <BlocoTextoEditor
          id={bloco.id}
          rotulo={`Texto do bloco ${numero}`}
          texto={bloco.texto}
          erro={erro}
          aoMudar={(texto) => aplicar((e) => editarTexto(e, bloco.id, texto))}
          anotacoes={bloco.anotacoes}
          aoMudarAnotacoes={(anotacoes) => aplicar((e) => editarAnotacoes(e, bloco.id, anotacoes))}
        />
      ) : null,
  },
  {
    tipo: "video",
    nome: "vídeo",
    botaoAdicionar: "Adicionar vídeo",
    renderizar: ({ bloco, numero, aplicar, erro }) =>
      bloco.tipo === "video" ? <BlocoVideoEditor bloco={bloco} numero={numero} aplicar={aplicar} erro={erro} /> : null,
  },
  {
    tipo: "fotos",
    nome: "fotos",
    botaoAdicionar: "Adicionar fotos",
    renderizar: ({ bloco, numero, aplicar, imagens, erro }) =>
      bloco.tipo === "fotos" ? <BlocoFotosEditor bloco={bloco} numero={numero} aplicar={aplicar} imagens={imagens} erro={erro} /> : null,
  },
];

const nomeDoTipo = (tipo: TipoDeBloco) => TIPOS_DE_BLOCO.find((t) => t.tipo === tipo)?.nome ?? (tipo === "video" ? "vídeo" : "fotos");

export function EditorBlocos({
  blocos,
  aplicar,
  erroDoBloco,
  novoId,
  imagens,
}: {
  blocos: BlocoEditor[];
  aplicar: Aplicar;
  /** Posição (1, 2, 3…) do bloco com problema e a mensagem. */
  erroDoBloco?: { posicao: number; mensagem: string } | null;
  novoId: () => string;
  imagens: ImagensDoEditor;
}) {
  const [confirmando, setConfirmando] = useState<string | null>(null);

  return (
    <section aria-labelledby="titulo-conteudo" className="flex flex-col gap-4">
      <h2 id="titulo-conteudo" className="text-xl text-tinta">
        Conteúdo
      </h2>
      {blocos.length === 0 && <p className="text-base text-tinta-suave">Nenhum bloco ainda. Adicione um bloco de texto para começar.</p>}
      <ol className="flex flex-col gap-4">
        {blocos.map((bloco, i) => {
          const numero = i + 1;
          const nome = nomeDoTipo(bloco.tipo);
          const definicao = TIPOS_DE_BLOCO.find((t) => t.tipo === bloco.tipo);
          const erro = erroDoBloco?.posicao === numero ? erroDoBloco.mensagem : undefined;
          return (
            <li
              key={bloco.id}
              data-testid="bloco-editor"
              className={`flex flex-col gap-3 rounded-cartao border-2 bg-superficie p-4 ${erro ? "border-erro" : "border-borda"}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-titulo text-lg font-extrabold text-tinta">
                  Bloco {numero} · {nome.charAt(0).toUpperCase() + nome.slice(1)}
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={BOTAO_PEQUENO}
                    disabled={i === 0}
                    aria-label={`Subir bloco ${numero}, ${nome}`}
                    onClick={() => aplicar((e) => moverBloco(e, i, "cima"))}
                  >
                    Subir
                  </button>
                  <button
                    type="button"
                    className={BOTAO_PEQUENO}
                    disabled={i === blocos.length - 1}
                    aria-label={`Descer bloco ${numero}, ${nome}`}
                    onClick={() => aplicar((e) => moverBloco(e, i, "baixo"))}
                  >
                    Descer
                  </button>
                  <button
                    type="button"
                    className={BOTAO_PEQUENO}
                    aria-label={`Remover bloco ${numero}, ${nome}`}
                    onClick={() => setConfirmando(bloco.id)}
                  >
                    Remover
                  </button>
                </div>
              </div>
              {confirmando === bloco.id && (
                <div role="alertdialog" aria-label={`Confirmar remoção do bloco ${numero}`} className="flex flex-col gap-3 rounded-controle border-2 border-erro bg-erro-fundo p-3">
                  <p className="text-base text-erro-texto">Remover o bloco {numero} ({nome})? O que está nele será perdido quando você salvar.</p>
                  <button
                    type="button"
                    className={classesBotao("perigo")}
                    onClick={() => {
                      setConfirmando(null);
                      aplicar((e) => removerBloco(e, bloco.id));
                    }}
                  >
                    Confirmar remoção
                  </button>
                  <button type="button" className={classesBotao("secundario")} onClick={() => setConfirmando(null)}>
                    Cancelar
                  </button>
                </div>
              )}
              {(definicao?.renderizar ?? BlocoSemEdicao)({ bloco, numero, aplicar, imagens, erro })}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Adicionar bloco">
        {TIPOS_DE_BLOCO.map((t) => (
          <button
            key={t.tipo}
            type="button"
            className={`${BOTAO_PEQUENO} px-4`}
            onClick={() => aplicar((e) => adicionarBloco(e, t.tipo, novoId))}
          >
            {t.botaoAdicionar}
          </button>
        ))}
      </div>
    </section>
  );
}
