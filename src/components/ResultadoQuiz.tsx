"use client";
// O resultado do quiz, depois do envio: "Você acertou X de Y" e, por pergunta, o que a pessoa marcou, a alternativa correta
// (quando errou) e a explicação. Acerto e erro SEMPRE por texto e símbolo, nunca só por cor. Usado também na prévia.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { BotaoAmpliarImagem, ImagemDaPergunta, ImagemQuiz } from "@/components/ImagemQuiz";
import { mensagemResultado, rotuloItem } from "@/lib/quiz/pontuacao";
import type { PerguntaParaResponder } from "@/lib/quiz/consultas";
import type { ItemCorrecao } from "@/app/(app)/estudos/[id]/quiz/acoes";

export function ResultadoQuiz({
  perguntas,
  itens,
  acertos,
  total,
  estudoId,
  onRefazer,
  voltarHref,
  voltarTexto = "Voltar ao estudo",
}: {
  perguntas: PerguntaParaResponder[];
  itens: ItemCorrecao[] | null;
  acertos: number;
  total: number;
  estudoId: string;
  onRefazer: () => void;
  voltarHref?: string;
  voltarTexto?: string;
}) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus();
  }, []);
  const m = mensagemResultado(acertos, total);
  const textoDe = (perguntaId: string, alternativaId: string | null) =>
    perguntas.find((p) => p.id === perguntaId)?.alternativas.find((a) => a.id === alternativaId)?.texto ?? "";

  return (
    <section className="flex flex-col gap-4" data-testid="resultado-quiz">
      <h1 ref={titulo} tabIndex={-1} className="text-2xl font-bold text-blue-950 focus:outline-none" data-testid="resultado-titulo">
        {m.titulo}
      </h1>
      <p className="text-lg text-slate-900">{m.complemento}</p>
      {itens ? (
        <ol className="flex flex-col gap-4">
          {perguntas.map((p, i) => {
            const item = itens.find((x) => x.pergunta_id === p.id);
            if (!item) return null;
            const rotulo = rotuloItem(item.acertou);
            return (
              <li key={p.id} className="flex flex-col gap-2 rounded-lg border-2 border-slate-400 p-3" data-testid="item-resultado">
                <p className="text-base font-semibold text-slate-900">
                  {i + 1}. {p.enunciado}
                </p>
                {p.imagem && <ImagemDaPergunta estudoId={estudoId} imagem={p.imagem} lenta />}
                <p className={`text-lg font-bold ${item.acertou ? "text-green-900" : "text-red-900"}`}>
                  {rotulo.texto} <span aria-hidden="true">{rotulo.simbolo}</span>
                </p>
                <p className="text-base text-slate-900">Você marcou: {textoDe(p.id, item.marcada_id)}</p>
                {!item.acertou && <p className="text-base text-slate-900">Resposta correta: {textoDe(p.id, item.correta_id)}</p>}
                {/* Com imagem, a correção mostra TODAS as alternativas com as suas imagens; a correta e a marcada vão por TEXTO e símbolo,
                    nunca só por cor. Sem imagem, a tela é a mesma de antes. */}
                {p.alternativas.some((a) => a.imagem) && (
                  <ul className="flex flex-col gap-2" aria-label={`Alternativas da pergunta ${i + 1}`} data-testid="alternativas-resultado">
                    {p.alternativas.map((a, m) => {
                      const correta = a.id === item.correta_id;
                      const marcada = a.id === item.marcada_id;
                      return (
                        <li key={a.id} className={`flex flex-col gap-2 rounded-lg border-2 p-2 ${correta ? "border-green-900 bg-green-50" : "border-slate-400"}`}>
                          <p className="text-base text-slate-900">
                            {m + 1}. {a.texto}
                          </p>
                          {(correta || marcada) && (
                            <p className="text-base font-bold text-slate-900">
                              {correta && (
                                <span>
                                  <span aria-hidden="true">✔ </span>Resposta correta
                                </span>
                              )}
                              {correta && marcada && " · "}
                              {marcada && <span>Sua resposta</span>}
                            </p>
                          )}
                          {a.imagem && (
                            <>
                              <ImagemQuiz estudoId={estudoId} imagem={a.imagem} tamanho="miniatura" lenta classe="!w-48" />
                              <BotaoAmpliarImagem estudoId={estudoId} imagem={a.imagem} rotulo={`da alternativa ${m + 1}`} />
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {item.explicacao && <p className="text-base text-slate-800">{item.explicacao}</p>}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-base text-slate-800">Esta tentativa já tinha sido enviada. A pontuação foi mantida.</p>
      )}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onRefazer}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Refazer quiz
        </button>
        <Link
          href={voltarHref ?? `/estudos/${estudoId}`}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          {voltarTexto}
        </Link>
      </div>
    </section>
  );
}
