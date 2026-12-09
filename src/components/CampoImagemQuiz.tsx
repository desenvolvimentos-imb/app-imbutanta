"use client";
// A imagem de uma pergunta ou de uma alternativa no editor do quiz: "Adicionar imagem", miniatura pequena (para a lista de perguntas
// não ficar pesada), descrição OBRIGATÓRIA com a explicação de para que serve, "Trocar" e "Remover". Componente "burro": quem prepara
// o arquivo e guarda o estado é o `EditorQuiz`. Erros junto do campo, rótulos sempre visíveis, alvos de toque de 44 px.
import { useRef, useState } from "react";
import type { ImagemEditor } from "@/lib/quiz/editor";
import { MAX_DESCRICAO_IMAGEM } from "@/lib/quiz/limites";

const BOTAO =
  "inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-slate-500 bg-white px-3 text-base font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-50";
const CAMPO =
  "w-full rounded-lg border-2 border-slate-500 bg-white p-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 read-only:bg-slate-100";

export function CampoImagemQuiz({
  idBase,
  rotulo,
  imagem,
  urlMiniatura,
  somenteLeitura,
  podeAdicionar,
  semDescricao,
  aoEscolher,
  aoDescricao,
  aoRemover,
}: {
  /** Prefixo dos ids do DOM (ligam o rótulo, o campo e o erro). */
  idBase: string;
  /** Onde a imagem entra, em texto para quem lê: "da pergunta 1", "da alternativa 2 da pergunta 1". */
  rotulo: string;
  imagem: ImagemEditor | null;
  /** O endereço da miniatura: arquivo local (ainda não salva) ou a rota de imagem. */
  urlMiniatura: (imagem: ImagemEditor) => string;
  somenteLeitura: boolean;
  /** Ainda cabe mais uma imagem neste quiz? (trocar uma que já existe sempre pode) */
  podeAdicionar: boolean;
  /** A descrição está faltando (erro marcado pelo editor). */
  semDescricao: boolean;
  /** Prepara o arquivo escolhido; devolve a mensagem em português se foi recusado (e nada muda no que a pessoa escreveu). */
  aoEscolher: (arquivo: File) => Promise<string | null>;
  aoDescricao: (descricao: string) => void;
  aoRemover: () => void;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [preparando, setPreparando] = useState(false);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setErroLocal(null);
    setPreparando(true);
    try {
      setErroLocal(await aoEscolher(arquivo));
    } finally {
      setPreparando(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  const idDescricao = `${idBase}-descricao`;
  const idErro = `${idBase}-erro`;
  const mensagem = erroLocal ?? (semDescricao ? "Escreva a descrição da imagem: ela serve a quem usa leitor de tela." : null);

  if (somenteLeitura) {
    return imagem ? (
      <div className="flex flex-col gap-1" data-testid="imagem-editor">
        {/* eslint-disable-next-line @next/next/no-img-element -- rota autenticada de arquivo */}
        <img src={urlMiniatura(imagem)} alt={imagem.descricao} className="max-h-24 w-auto self-start rounded border border-slate-300" />
        <p className="text-sm text-slate-800">Descrição da imagem {rotulo}: {imagem.descricao}</p>
      </div>
    ) : null;
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-300 p-2" data-testid="imagem-editor">
      <input
        ref={entrada}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        aria-label={`Arquivo da imagem ${rotulo}`}
        onChange={(e) => void escolher(e.currentTarget.files?.[0])}
      />

      {imagem && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura local (blob:) ou rota autenticada */}
          <img
            src={urlMiniatura(imagem)}
            alt={imagem.descricao ? `Miniatura: ${imagem.descricao}` : `Miniatura da imagem ${rotulo}`}
            className="max-h-24 w-auto self-start rounded border border-slate-300 object-contain"
            data-testid="miniatura-imagem"
          />
          <div className="flex flex-col gap-1">
            <label htmlFor={idDescricao} className="text-base font-semibold text-slate-900">
              Descrição da imagem {rotulo}
            </label>
            <p id={`${idBase}-ajuda`} className="text-sm text-slate-700">
              Descreva o que se vê. Ela é lida por quem usa leitor de tela e aparece no lugar da imagem se ela não carregar.
            </p>
            <input
              id={idDescricao}
              type="text"
              value={imagem.descricao}
              maxLength={MAX_DESCRICAO_IMAGEM}
              required
              aria-describedby={`${idBase}-ajuda${mensagem ? ` ${idErro}` : ""}`}
              aria-invalid={mensagem ? true : undefined}
              onChange={(e) => aoDescricao(e.target.value)}
              className={`${CAMPO} ${mensagem ? "border-red-800" : ""}`}
            />
            <p className="text-sm text-slate-700">
              {imagem.descricao.length}/{MAX_DESCRICAO_IMAGEM}
            </p>
          </div>
        </>
      )}

      {preparando && (
        <p role="status" className="text-base text-slate-800">
          Preparando a imagem…
        </p>
      )}
      {mensagem && (
        <p id={idErro} role="alert" className="text-base font-semibold text-red-900" data-testid="erro-imagem">
          {mensagem}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {(imagem || podeAdicionar) && (
          <button type="button" className={BOTAO} disabled={preparando} onClick={() => entrada.current?.click()}>
            {imagem ? `Trocar imagem ${rotulo}` : `Adicionar imagem ${rotulo}`}
          </button>
        )}
        {imagem && (
          <button type="button" className={BOTAO} disabled={preparando} onClick={aoRemover}>
            Remover imagem {rotulo}
          </button>
        )}
      </div>
      {!imagem && !podeAdicionar && (
        <p className="text-sm text-slate-700" data-testid="limite-imagens">
          Este quiz já tem o máximo de imagens. Remova uma para acrescentar outra.
        </p>
      )}
      {!imagem && podeAdicionar && (
        <p className="text-sm text-slate-700">Fotos de pessoas, principalmente de crianças, só devem ser enviadas com autorização.</p>
      )}
    </div>
  );
}
