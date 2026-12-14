"use client";
// As fotos de UM bloco na leitura: miniaturas que são botões; tocar numa foto abre a mesma ampliada num `<dialog>` modal, com
// Fechar, Anterior e Próxima ("Foto 2 de 7") e que passa por TODAS as fotos do estudo (não só as do bloco). Esc fecha, as
// setas esquerda e direita passam de foto, e o foco volta para a foto que abriu. As imagens são carregadas sob demanda
// (`loading="lazy"`), depois do texto. Nada é pedido a terceiros: as fotos vêm do próprio app, pela rota protegida por sessão.
import { useRef, useState } from "react";
import { classesBotao } from "@/components/estilos-botao";

export type FotoDaGaleria = { id: string; descricao: string; legenda: string | null };

const BOTAO = classesBotao("secundario");

const enderecoDaFoto = (estudoId: string, fotoId: string) => `/estudos/${estudoId}/imagem/${fotoId}?t=leitura`;

export function GaleriaFotos({
  estudoId,
  fotos,
  todas,
  inicio,
}: {
  estudoId: string;
  /** As fotos deste bloco. */
  fotos: FotoDaGaleria[];
  /** TODAS as fotos do estudo, na ordem da página (a ampliada passa por elas). */
  todas: FotoDaGaleria[];
  /** Posição, em `todas`, da primeira foto deste bloco. */
  inicio: number;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const quemAbriu = useRef<HTMLElement | null>(null);
  const botaoAnterior = useRef<HTMLButtonElement>(null);
  const botaoProxima = useRef<HTMLButtonElement>(null);
  const [aberta, setAberta] = useState<number | null>(null);

  const atual = aberta === null ? null : todas[aberta];

  function abrir(posicao: number, botao: HTMLElement) {
    quemAbriu.current = botao;
    setAberta(posicao);
    dialogo.current?.showModal();
  }

  function fechar() {
    dialogo.current?.close();
  }

  function ir(passo: -1 | 1) {
    if (aberta === null) return;
    const destino = Math.min(todas.length - 1, Math.max(0, aberta + passo));
    setAberta(destino);
    // O botão que chegou ao fim fica desabilitado e perderia o foco (e com ele as setas do teclado): o foco passa para o outro.
    if (destino === todas.length - 1 && passo === 1) botaoAnterior.current?.focus();
    if (destino === 0 && passo === -1) botaoProxima.current?.focus();
  }

  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2" data-testid="bloco-fotos">
        {fotos.map((foto, j) => (
          <li key={foto.id}>
            <figure className="flex flex-col gap-1">
              <button
                type="button"
                onClick={(e) => abrir(inicio + j, e.currentTarget)}
                aria-haspopup="dialog"
                className="block overflow-hidden rounded-cartao border border-borda focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- foto guardada pelo app, servida pela rota autenticada */}
                <img
                  src={enderecoDaFoto(estudoId, foto.id)}
                  alt={foto.descricao}
                  loading="lazy"
                  decoding="async"
                  className="moldura-de-foto h-auto max-h-96 w-full object-cover"
                />
                <span className="sr-only">(toque para ampliar)</span>
              </button>
              {foto.legenda && <figcaption className="break-words text-sm text-tinta-suave">{foto.legenda}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogo}
        aria-label="Foto ampliada"
        onClose={() => {
          setAberta(null);
          quemAbriu.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === dialogo.current) fechar();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            ir(-1);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            ir(1);
          }
        }}
        className="m-auto w-[min(100vw-1rem,48rem)] max-w-none rounded-cartao border border-borda bg-superficie p-0 backdrop:bg-veu"
      >
        {atual && aberta !== null && (
          <div className="flex max-h-[92vh] flex-col gap-3 overflow-y-auto p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- foto guardada pelo app, servida pela rota autenticada */}
            <img
              key={atual.id}
              src={enderecoDaFoto(estudoId, atual.id)}
              alt={atual.descricao}
              data-testid="foto-ampliada"
              className="moldura-de-foto h-auto max-h-[65vh] w-full rounded-controle object-contain"
            />
            {atual.legenda && <p className="break-words text-base text-tinta">{atual.legenda}</p>}
            <p className="text-center text-base font-medium text-tinta" aria-live="polite">
              Foto {aberta + 1} de {todas.length}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button ref={botaoAnterior} type="button" className={BOTAO} onClick={() => ir(-1)} disabled={aberta === 0}>
                Anterior
              </button>
              <button type="button" className={BOTAO} onClick={fechar} autoFocus>
                Fechar
              </button>
              <button ref={botaoProxima} type="button" className={BOTAO} onClick={() => ir(1)} disabled={aberta === todas.length - 1}>
                Próxima
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
