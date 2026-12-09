"use client";
// Imagem do quiz na tela do leitor (e na prévia): espaço reservado com a proporção real (a tela não "pula"), carregamento depois do
// texto, descrição no lugar quando a imagem falha (com "Tentar carregar de novo") e ampliação em `<dialog>` nativo (foco preso,
// Esc fecha e o foco volta para o botão que abriu: o leitor continua exatamente na pergunta, com a alternativa já marcada).
// Os componentes NÃO sabem qual alternativa é a correta: a imagem é só conteúdo (RF-023). Contrato: specs/016-quiz-com-imagens.
import { useEffect, useRef, useState } from "react";
import type { ImagemDoQuiz } from "@/lib/quiz/consultas";
import { estiloDoEspaco, urlDaImagem } from "@/lib/quiz/imagem-leitor";

const BOTAO_TEXTO =
  "inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-blue-900 bg-white px-3 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

type Estado = "carregando" | "ok" | "falhou";

/**
 * A imagem com o espaço reservado. `aoAmpliar`: quando dado, a imagem inteira vira o botão de ampliar (imagem da pergunta). Para a
 * imagem de uma alternativa, o botão de ampliar é OUTRO elemento (`BotaoAmpliarImagem`), nunca filho do rótulo que marca a resposta.
 */
export function ImagemQuiz({
  estudoId,
  imagem,
  tamanho = "leitura",
  lenta = false,
  aoAmpliar,
  classe = "",
}: {
  estudoId: string;
  imagem: ImagemDoQuiz;
  tamanho?: "leitura" | "miniatura";
  /** Carrega só quando chegar perto da tela (a lista do resultado). */
  lenta?: boolean;
  aoAmpliar?: () => void;
  classe?: string;
}) {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [tentativa, setTentativa] = useState(0);
  const img = useRef<HTMLImageElement>(null);

  // Imagem que já chegou (cache) ou já falhou ANTES de o React ligar `onLoad`/`onError` (a página vem do servidor com o <img>
  // pronto): `complete` já é verdadeiro e `naturalWidth` diz qual dos dois aconteceu.
  useEffect(() => {
    const el = img.current;
    if (!el?.complete) return;
    setEstado(el.naturalWidth > 0 ? "ok" : "falhou");
  }, [tentativa]);

  const espaco = estiloDoEspaco(imagem);

  if (estado === "falhou") {
    return (
      <div
        className={`flex w-full flex-col items-start gap-2 rounded-lg border-2 border-slate-500 bg-slate-100 p-3 ${classe}`}
        data-testid="imagem-falhou"
        role="group"
        aria-label="Imagem que não carregou"
      >
        <p className="text-base text-slate-900">
          <span className="font-semibold">Imagem: </span>
          {imagem.descricao}
        </p>
        <button
          type="button"
          className={BOTAO_TEXTO}
          onClick={() => {
            setEstado("carregando");
            setTentativa((n) => n + 1);
          }}
        >
          Tentar carregar de novo
        </button>
      </div>
    );
  }

  const figura = (
    // eslint-disable-next-line @next/next/no-img-element -- rota autenticada de arquivo (o `next/image` não a otimizaria)
    <img
      key={tentativa}
      ref={img}
      src={urlDaImagem(estudoId, imagem.id, tamanho, tentativa)}
      alt={imagem.descricao}
      width={imagem.largura}
      height={imagem.altura}
      decoding="async"
      loading={lenta ? "lazy" : "eager"}
      onLoad={() => setEstado("ok")}
      onError={() => setEstado("falhou")}
      className={`h-full w-full object-contain transition-opacity ${estado === "ok" ? "opacity-100" : "opacity-0"}`}
      data-testid="imagem-quiz"
    />
  );

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border border-slate-300 bg-slate-200 ${estado === "carregando" ? "animate-pulse motion-reduce:animate-none" : ""} ${classe}`}
      style={espaco}
      data-estado={estado}
    >
      {aoAmpliar && estado === "ok" ? (
        <button
          type="button"
          onClick={aoAmpliar}
          aria-label={`Ampliar imagem: ${imagem.descricao}`}
          className="block h-full w-full cursor-zoom-in focus:outline-3 focus:outline-offset-[-3px] focus:outline-blue-700"
          data-testid="ampliar-imagem"
        >
          {figura}
        </button>
      ) : (
        figura
      )}
    </div>
  );
}

/** A imagem ampliada, num diálogo nativo. O estado das respostas fica no componente pai, que não desmonta: nada se perde. */
export function DialogoImagemQuiz({
  estudoId,
  imagem,
  aberto,
  aoFechar,
}: {
  estudoId: string;
  imagem: ImagemDoQuiz;
  aberto: boolean;
  aoFechar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={dialogo}
      aria-label={`Imagem ampliada: ${imagem.descricao}`}
      // `close` também dispara com a tecla Esc: o pai volta a "fechado" e o foco volta ao botão que abriu.
      onClose={aoFechar}
      className="m-auto max-h-[95vh] w-[min(95vw,1100px)] rounded-lg border-2 border-slate-700 bg-white p-3 backdrop:bg-black/70"
      data-testid="dialogo-imagem"
    >
      {aberto && (
        <div className="flex flex-col gap-3">
          <button type="button" onClick={aoFechar} className={`${BOTAO_TEXTO} self-end`} data-testid="fechar-imagem">
            Fechar imagem
          </button>
          <ImagemQuiz estudoId={estudoId} imagem={imagem} classe="mx-auto" />
          <p className="text-base text-slate-900">{imagem.descricao}</p>
        </div>
      )}
    </dialog>
  );
}

/** A imagem da PERGUNTA: o toque ou clique nela a amplia. */
export function ImagemDaPergunta({ estudoId, imagem, lenta = false }: { estudoId: string; imagem: ImagemDoQuiz; lenta?: boolean }) {
  const [aberta, setAberta] = useState(false);
  return (
    <figure className="flex w-full justify-center" data-testid="imagem-da-pergunta">
      <ImagemQuiz estudoId={estudoId} imagem={imagem} lenta={lenta} aoAmpliar={() => setAberta(true)} />
      <DialogoImagemQuiz estudoId={estudoId} imagem={imagem} aberto={aberta} aoFechar={() => setAberta(false)} />
    </figure>
  );
}

/** O botão de ampliar a imagem de uma ALTERNATIVA: ação separada, irmã do rótulo da alternativa (não marca nem desmarca nada). */
export function BotaoAmpliarImagem({ estudoId, imagem, rotulo }: { estudoId: string; imagem: ImagemDoQuiz; rotulo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        className={BOTAO_TEXTO}
        aria-label={`Ampliar imagem ${rotulo}: ${imagem.descricao}`}
        data-testid="ampliar-imagem-alternativa"
      >
        Ampliar imagem
      </button>
      <DialogoImagemQuiz estudoId={estudoId} imagem={imagem} aberto={aberta} aoFechar={() => setAberta(false)} />
    </>
  );
}
