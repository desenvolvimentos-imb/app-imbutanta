"use client";
// O resultado do quiz, depois do envio: "Você acertou X de Y" e, por pergunta, o que a pessoa marcou, a alternativa correta
// (quando errou) e a explicação. Acerto e erro SEMPRE por texto e ícone, nunca só por cor. Usado também na prévia.
// Visual (021): cartão de destaque com o total, um cartão por pergunta, ações ("Refazer quiz", "Voltar ao estudo") na barra fixa.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { BotaoAmpliarImagem, ImagemDaPergunta, ImagemQuiz } from "@/components/ImagemQuiz";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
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
      <div className={`${classesCartao("destaque")} flex flex-col items-center gap-2 text-center`}>
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-sobre-marca-rotulo">Resultado</p>
        <h1 ref={titulo} tabIndex={-1} className="text-[30px] leading-[1.15] focus:outline-none" data-testid="resultado-titulo">
          {m.titulo}
        </h1>
        <p className="text-base text-sobre-marca">{m.complemento}</p>
      </div>
      {itens ? (
        <ol className="flex flex-col gap-3">
          {perguntas.map((p, i) => {
            const item = itens.find((x) => x.pergunta_id === p.id);
            if (!item) return null;
            const rotulo = rotuloItem(item.acertou);
            return (
              <li key={p.id} className={`${classesCartao("padrao")} flex flex-col gap-2`} data-testid="item-resultado">
                <p className="flex flex-wrap items-center gap-2">
                  <Etiqueta tom={item.acertou ? "sucesso" : "erro"} icone={item.acertou ? "confirmar" : "fechar"}>
                    {rotulo.texto}
                  </Etiqueta>
                  <span className="text-[13px] font-bold text-tinta-suave">Pergunta {i + 1}</span>
                </p>
                <p className="text-base font-bold text-tinta">{p.enunciado}</p>
                {p.imagem && <ImagemDaPergunta estudoId={estudoId} imagem={p.imagem} lenta />}
                <p className="text-base text-tinta">Você marcou: {textoDe(p.id, item.marcada_id)}</p>
                {!item.acertou && (
                  <p className="text-base text-tinta">
                    Resposta correta: <strong>{textoDe(p.id, item.correta_id)}</strong>
                  </p>
                )}
                {/* Com imagem, a correção mostra TODAS as alternativas com as suas imagens; a correta e a marcada vão por TEXTO e ícone,
                    nunca só por cor. Sem imagem, a tela é a mesma de antes. */}
                {p.alternativas.some((a) => a.imagem) && (
                  <ul className="flex flex-col gap-2" aria-label={`Alternativas da pergunta ${i + 1}`} data-testid="alternativas-resultado">
                    {p.alternativas.map((a, n) => {
                      const correta = a.id === item.correta_id;
                      const marcada = a.id === item.marcada_id;
                      return (
                        <li key={a.id} className={`flex flex-col gap-2 rounded-controle border-2 p-2 ${correta ? "border-sucesso-texto bg-sucesso-fundo" : "border-borda"}`}>
                          <p className="text-base text-tinta">
                            {n + 1}. {a.texto}
                          </p>
                          {(correta || marcada) && (
                            <p className="flex flex-wrap items-center gap-1 text-base font-bold text-tinta">
                              {correta && (
                                <span className="inline-flex items-center gap-1">
                                  <Icone nome="confirmar" tamanho={20} className="size-4" />
                                  Resposta correta
                                </span>
                              )}
                              {correta && marcada && " · "}
                              {marcada && <span>Sua resposta</span>}
                            </p>
                          )}
                          {a.imagem && (
                            <>
                              <ImagemQuiz estudoId={estudoId} imagem={a.imagem} tamanho="miniatura" lenta classe="!w-48" />
                              <BotaoAmpliarImagem estudoId={estudoId} imagem={a.imagem} rotulo={`da alternativa ${n + 1}`} />
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                {item.explicacao && <p className="text-sm text-tinta-suave"><TextoCampo texto={item.explicacao} /></p>}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-base text-tinta-suave">Esta tentativa já tinha sido enviada. A pontuação foi mantida.</p>
      )}
      <BarraDeAcao>
        <Link href={voltarHref ?? `/estudos/${estudoId}`} className={classesBotao("primario", "formulario")}>
          {voltarTexto}
        </Link>
        <button type="button" onClick={onRefazer} className={classesBotao("secundario", "formulario")}>
          Refazer quiz
        </button>
      </BarraDeAcao>
    </section>
  );
}
