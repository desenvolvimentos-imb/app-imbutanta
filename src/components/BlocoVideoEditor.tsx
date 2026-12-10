"use client";
// O bloco de vídeo do editor: campo do link do YouTube, botão Verificar (que pergunta ao YouTube PELO SERVIDOR), a
// pré-visualização antes de salvar e o título do vídeo (preenchido pelo YouTube, editável). Mexer no link desfaz a
// verificação: só vale o vídeo que foi verificado.
import { useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { editarVideo, type BlocoEditor } from "@/lib/estudos/editor";
import { MAX_TITULO_VIDEO } from "@/lib/estudos/validacao";
import { consultarVideo } from "@/app/(app)/estudos/gerenciar/acoes";
import type { Aplicar } from "@/components/EditorBlocos";

type Video = Extract<BlocoEditor, { tipo: "video" }>;

export function BlocoVideoEditor({ bloco, numero, aplicar, erro }: { bloco: Video; numero: number; aplicar: Aplicar; erro?: string }) {
  const [verificando, setVerificando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  const idLink = `video-link-${bloco.id}`;
  const idTitulo = `video-titulo-${bloco.id}`;
  const verificado = bloco.videoId !== "";

  async function verificar() {
    setVerificando(true);
    setFalha(null);
    try {
      const r = await consultarVideo(bloco.url);
      if (!r.ok) {
        setFalha(r.erro);
        return;
      }
      aplicar((e) => editarVideo(e, bloco.id, { videoId: r.videoId, titulo: r.titulo, previaId: r.previaId, previaUrl: r.previaDataUrl }));
    } catch {
      setFalha("Sem conexão. Verifique a internet e toque em Verificar de novo.");
    } finally {
      setVerificando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={idLink} className={CLASSES_ROTULO}>
          Link do vídeo do YouTube (bloco {numero})
        </label>
        <input
          id={idLink}
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://youtu.be/…"
          value={bloco.url}
          onChange={(e) => {
            const url = e.currentTarget.value;
            // Mexer no link desfaz a verificação anterior: o vídeo, o título e a imagem eram de OUTRO link.
            aplicar((s) => editarVideo(s, bloco.id, { url, videoId: "", previaId: null, previaUrl: null }));
            setFalha(null);
          }}
          aria-invalid={falha ? true : undefined}
          aria-describedby={falha ? `${idLink}-erro` : `${idLink}-ajuda`}
          className={CLASSES_CAMPO}
        />
        <p id={`${idLink}-ajuda`} className={CLASSES_DICA}>
          Só links do YouTube. O vídeo continua no YouTube; o app não guarda o arquivo.
        </p>
        {falha && (
          <p id={`${idLink}-erro`} role="alert" className={CLASSES_ERRO}>
            {falha}
          </p>
        )}
        <button type="button" className={classesBotao("secundario")} onClick={verificar} disabled={verificando || bloco.url.trim() === ""}>
          {verificando ? "Verificando…" : "Verificar"}
        </button>
      </div>

      {verificado && (
        <div className="flex flex-col gap-3" data-testid="video-verificado">
          {bloco.previaUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagem protegida por sessão ou `data:` recém-baixada
            <img src={bloco.previaUrl} alt={`Pré-visualização do vídeo: ${bloco.titulo}`} className="aspect-video w-full rounded-cartao border border-borda object-cover" />
          ) : (
            <p className="rounded-controle border border-borda bg-superficie p-3 text-base text-tinta-suave">Vídeo verificado. Não foi possível obter uma imagem de pré-visualização; os leitores verão um cartão com o título.</p>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={idTitulo} className={CLASSES_ROTULO}>
              Título do vídeo
            </label>
            <input
              id={idTitulo}
              type="text"
              maxLength={MAX_TITULO_VIDEO}
              value={bloco.titulo}
              onChange={(e) => {
                const titulo = e.currentTarget.value;
                aplicar((s) => editarVideo(s, bloco.id, { titulo }));
              }}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? `${idTitulo}-erro` : `${idTitulo}-contador`}
              className={CLASSES_CAMPO}
            />
            <p id={`${idTitulo}-contador`} className={CLASSES_DICA} aria-live="polite">
              {bloco.titulo.length} de {MAX_TITULO_VIDEO}
            </p>
          </div>
        </div>
      )}
      {erro && (
        <p id={`${idTitulo}-erro`} role="alert" className={CLASSES_ERRO}>
          {erro}
        </p>
      )}
    </div>
  );
}
