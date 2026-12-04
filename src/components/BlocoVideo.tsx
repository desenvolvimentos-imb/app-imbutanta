"use client";
// O bloco de vídeo na leitura: cartão em 16:9 com a imagem GUARDADA PELO APP (nada de i.ytimg.com), o título e o botão
// Assistir. Antes do toque NADA é pedido ao YouTube. Ao tocar: "Carregando…", o servidor confere que o vídeo continua
// disponível e então nasce o player em modo de privacidade reforçada; se o vídeo saiu do ar, uma mensagem clara com o link
// para tentar abrir no YouTube (o resto da página não muda). Resposta inconclusiva (rede): cria o player mesmo assim.
import { useState } from "react";
import { urlDeIncorporacao, urlDoVideo } from "@/lib/estudos/youtube";
import { verificarVideoParaAssistir } from "@/app/(app)/estudos/acoes";

type Estado = "parado" | "carregando" | "reproduzindo" | "indisponivel";

export function BlocoVideo({ estudoId, blocoId, videoId, titulo, previaId }: { estudoId: string; blocoId: string; videoId: string; titulo: string; previaId: string | null }) {
  const [estado, setEstado] = useState<Estado>("parado");

  async function assistir() {
    setEstado("carregando");
    try {
      const { situacao } = await verificarVideoParaAssistir(estudoId, blocoId);
      setEstado(situacao === "indisponivel" ? "indisponivel" : "reproduzindo");
    } catch {
      setEstado("reproduzindo"); // sem resposta do nosso servidor: deixa o próprio player dizer o que houver
    }
  }

  return (
    <figure className="flex flex-col gap-2" data-testid="bloco-video">
      <div className="overflow-hidden rounded-lg border border-slate-400 bg-slate-900">
        <div className="relative aspect-video w-full bg-slate-800">
          {estado === "reproduzindo" ? (
            <iframe
              src={urlDeIncorporacao(videoId)}
              title={titulo}
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : (
            previaId && (
              // eslint-disable-next-line @next/next/no-img-element -- imagem guardada pelo app, servida pela rota autenticada
              <img
                src={`/estudos/${estudoId}/imagem/${previaId}?t=leitura`}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )
          )}
        </div>
        {estado !== "reproduzindo" && (
          <div className="flex flex-col gap-3 bg-slate-900 p-3 text-white">
            <figcaption className="break-words text-lg font-semibold">{titulo}</figcaption>
            {estado !== "indisponivel" && (
              <button
                type="button"
                onClick={assistir}
                disabled={estado === "carregando"}
                aria-label={`Assistir: ${titulo}`}
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-white px-4 text-base font-semibold text-blue-950 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-white disabled:opacity-80"
              >
                {estado === "carregando" ? "Carregando…" : "Assistir"}
              </button>
            )}
          </div>
        )}
      </div>
      {estado === "indisponivel" ? (
        <div role="status" className="flex flex-col gap-2 rounded-lg border border-amber-800 bg-amber-50 p-3 text-amber-950">
          <p className="text-base">Este vídeo não está mais disponível no YouTube.</p>
          <a
            href={urlDoVideo(videoId)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center text-base font-semibold text-blue-900 underline"
          >
            Tentar abrir no YouTube
          </a>
        </div>
      ) : (
        <p className="text-sm text-slate-700">Este vídeo é exibido pelo YouTube.</p>
      )}
    </figure>
  );
}
