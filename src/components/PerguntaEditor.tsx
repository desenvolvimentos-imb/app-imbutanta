"use client";
// Uma pergunta no editor, em cartão numerado: enunciado com contador, alternativas (campo, "Esta é a correta", Subir, Descer,
// Remover), explicação opcional e os botões da pergunta. Rótulos SEMPRE visíveis (nunca só placeholder); erro junto do campo,
// ligado por `aria-describedby`. Componente "burro": quem decide é o `EditorQuiz`.
import { useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_DICA } from "@/components/estilos-campo";
import { CampoImagemQuiz } from "@/components/CampoImagemQuiz";
import type { EditorPergunta, ImagemEditor } from "@/lib/quiz/editor";
import { podeAdicionarAlternativa } from "@/lib/quiz/editor";
import { MAX_ALTERNATIVA, MAX_ENUNCIADO, MAX_EXPLICACAO, MIN_ALTERNATIVAS } from "@/lib/quiz/limites";

const BOTAO = `${classesBotao("secundario")} !w-auto min-h-11 px-3 disabled:opacity-50`;
const CAMPO =
  "w-full rounded-controle border-2 border-borda-controle bg-superficie p-3 text-base text-tinta focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca read-only:bg-fundo";

export type AcoesDaPergunta = {
  onEnunciado: (texto: string) => void;
  onExplicacao: (texto: string) => void;
  onAlternativa: (alternativaId: string, texto: string) => void;
  onCorreta: (alternativaId: string) => void;
  onMoverAlternativa: (alternativaId: string, sentido: "subir" | "descer") => void;
  onRemoverAlternativa: (alternativaId: string) => void;
  onAdicionarAlternativa: () => void;
  onMoverPergunta: (sentido: "subir" | "descer") => void;
  onRemoverPergunta: () => void;
  // Imagens (feature 016). `onImagem…` prepara o arquivo e devolve a mensagem de recusa (ou `null` se foi aceito).
  onImagemPergunta: (arquivo: File) => Promise<string | null>;
  onDescricaoImagemPergunta: (descricao: string) => void;
  onRemoverImagemPergunta: () => void;
  onImagemAlternativa: (alternativaId: string, arquivo: File) => Promise<string | null>;
  onDescricaoImagemAlternativa: (alternativaId: string, descricao: string) => void;
  onRemoverImagemAlternativa: (alternativaId: string) => void;
};

export const idDoCampo = (n: number, campo: string) => `pergunta-${n}-${campo.replace(":", "-")}`;

export function PerguntaEditor({
  pergunta,
  numero,
  total,
  somenteLeitura,
  campoComProblema,
  mensagemDoProblema,
  urlMiniatura,
  podeAdicionarImagem,
  acoes,
}: {
  pergunta: EditorPergunta;
  /** 1 a N. */
  numero: number;
  total: number;
  somenteLeitura: boolean;
  /** O campo desta pergunta com erro (`enunciado`, `alternativa:2`, `correta`...), se houver. */
  campoComProblema: string | null;
  mensagemDoProblema: string | null;
  /** O endereço da miniatura de uma imagem (arquivo local ou rota). */
  urlMiniatura: (imagem: ImagemEditor) => string;
  /** Ainda cabe mais uma imagem no quiz? */
  podeAdicionarImagem: boolean;
  acoes: AcoesDaPergunta;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const temTexto = pergunta.enunciado.trim() !== "" || pergunta.explicacao.trim() !== "" || pergunta.alternativas.some((a) => a.texto.trim() !== "");
  const erro = (campo: string) => (campoComProblema === campo ? idDoCampo(numero, "erro") : undefined);
  const campoDoErro = (campo: string) => campoComProblema === campo;
  const classeErro = "border-erro";

  return (
    <fieldset className="flex flex-col gap-3 rounded-cartao border-2 border-borda bg-superficie p-4" data-testid="pergunta-editor">
      <legend className="px-1 font-titulo text-lg font-extrabold text-marca">Pergunta {numero}</legend>

      {mensagemDoProblema && (
        <p id={idDoCampo(numero, "erro")} role="alert" className="text-base font-semibold text-erro-texto" data-testid="erro-campo">
          {mensagemDoProblema}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={idDoCampo(numero, "enunciado")} className="text-base font-semibold text-tinta">
          Enunciado da pergunta {numero}
        </label>
        <textarea
          id={idDoCampo(numero, "enunciado")}
          rows={3}
          value={pergunta.enunciado}
          readOnly={somenteLeitura}
          maxLength={MAX_ENUNCIADO}
          aria-describedby={erro("enunciado")}
          aria-invalid={campoDoErro("enunciado") || undefined}
          onChange={(e) => acoes.onEnunciado(e.target.value)}
          className={`${CAMPO} ${campoDoErro("enunciado") ? classeErro : ""}`}
        />
        <p className={CLASSES_DICA} aria-live="off">
          {pergunta.enunciado.length}/{MAX_ENUNCIADO}
        </p>
      </div>

      <CampoImagemQuiz
        idBase={idDoCampo(numero, "imagem")}
        rotulo={`da pergunta ${numero}`}
        imagem={pergunta.imagem ?? null}
        urlMiniatura={urlMiniatura}
        somenteLeitura={somenteLeitura}
        podeAdicionar={podeAdicionarImagem}
        semDescricao={campoComProblema === "imagem"}
        aoEscolher={acoes.onImagemPergunta}
        aoDescricao={acoes.onDescricaoImagemPergunta}
        aoRemover={acoes.onRemoverImagemPergunta}
      />

      <div role="radiogroup" aria-label={`Alternativas da pergunta ${numero}`} className="flex flex-col gap-3">
        {pergunta.alternativas.map((a, m) => {
          const pos = m + 1;
          const marcada = pergunta.corretaId === a.id;
          const ocupada = campoComProblema === `alternativa:${pos}` || campoComProblema === `repetida:${pos}`;
          return (
            <div key={a.id} className="flex flex-col gap-2 rounded-controle border border-borda p-3" data-testid="alternativa-editor">
              <label htmlFor={idDoCampo(numero, `alt-${pos}`)} className="text-base font-semibold text-tinta">
                Alternativa {pos} da pergunta {numero}
              </label>
              <input
                id={idDoCampo(numero, `alt-${pos}`)}
                type="text"
                value={a.texto}
                readOnly={somenteLeitura}
                maxLength={MAX_ALTERNATIVA}
                aria-describedby={ocupada ? idDoCampo(numero, "erro") : undefined}
                aria-invalid={ocupada || undefined}
                onChange={(e) => acoes.onAlternativa(a.id, e.target.value)}
                className={`${CAMPO} ${ocupada ? classeErro : ""}`}
              />
              <p className={CLASSES_DICA}>
                {a.texto.length}/{MAX_ALTERNATIVA}
              </p>
              <CampoImagemQuiz
                idBase={idDoCampo(numero, `imagem-${pos}`)}
                rotulo={`da alternativa ${pos} da pergunta ${numero}`}
                imagem={a.imagem ?? null}
                urlMiniatura={urlMiniatura}
                somenteLeitura={somenteLeitura}
                podeAdicionar={podeAdicionarImagem}
                semDescricao={campoComProblema === `imagem:${pos}`}
                aoEscolher={(arquivo) => acoes.onImagemAlternativa(a.id, arquivo)}
                aoDescricao={(d) => acoes.onDescricaoImagemAlternativa(a.id, d)}
                aoRemover={() => acoes.onRemoverImagemAlternativa(a.id)}
              />
              <label className="flex min-h-11 items-center gap-3 text-base text-tinta">
                <input
                  type="radio"
                  name={`correta-${pergunta.id}`}
                  checked={marcada}
                  disabled={somenteLeitura}
                  onChange={() => acoes.onCorreta(a.id)}
                  className="size-6 accent-marca"
                />
                Esta é a correta
                <span className="sr-only"> (alternativa {pos} da pergunta {numero})</span>
              </label>
              {!somenteLeitura && (
                <div className="flex flex-wrap gap-2">
                  {m > 0 && (
                    <button type="button" className={BOTAO} onClick={() => acoes.onMoverAlternativa(a.id, "subir")}>
                      Subir alternativa {pos} da pergunta {numero}
                    </button>
                  )}
                  {m < pergunta.alternativas.length - 1 && (
                    <button type="button" className={BOTAO} onClick={() => acoes.onMoverAlternativa(a.id, "descer")}>
                      Descer alternativa {pos} da pergunta {numero}
                    </button>
                  )}
                  {pergunta.alternativas.length > MIN_ALTERNATIVAS && (
                    <button type="button" className={BOTAO} onClick={() => acoes.onRemoverAlternativa(a.id)}>
                      Remover alternativa {pos} da pergunta {numero}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!somenteLeitura && podeAdicionarAlternativa(pergunta) && (
        <button type="button" className={BOTAO} onClick={acoes.onAdicionarAlternativa}>
          Adicionar alternativa à pergunta {numero}
        </button>
      )}
      {!somenteLeitura && !podeAdicionarAlternativa(pergunta) && (
        <p className={CLASSES_DICA}>Esta pergunta já tem o máximo de alternativas.</p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={idDoCampo(numero, "explicacao")} className="text-base font-semibold text-tinta">
          Explicação da pergunta {numero} (opcional)
        </label>
        <textarea
          id={idDoCampo(numero, "explicacao")}
          rows={2}
          value={pergunta.explicacao}
          readOnly={somenteLeitura}
          maxLength={MAX_EXPLICACAO}
          onChange={(e) => acoes.onExplicacao(e.target.value)}
          className={CAMPO}
        />
        <p className={CLASSES_DICA}>
          {pergunta.explicacao.length}/{MAX_EXPLICACAO}
        </p>
      </div>

      {!somenteLeitura && (
        <div className="flex flex-wrap gap-2">
          {numero > 1 && (
            <button type="button" className={BOTAO} onClick={() => acoes.onMoverPergunta("subir")}>
              Subir pergunta {numero}
            </button>
          )}
          {numero < total && (
            <button type="button" className={BOTAO} onClick={() => acoes.onMoverPergunta("descer")}>
              Descer pergunta {numero}
            </button>
          )}
          {!confirmando ? (
            <button type="button" className={BOTAO} onClick={() => (temTexto ? setConfirmando(true) : acoes.onRemoverPergunta())}>
              Remover pergunta {numero}
            </button>
          ) : (
            <div role="alertdialog" aria-label={`Remover a pergunta ${numero}?`} className="flex w-full flex-col gap-2 rounded-controle border-2 border-erro bg-erro-fundo p-3">
              <p className="text-base text-erro-texto">Remover a pergunta {numero}? O que foi escrito nela será perdido.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={`${classesBotao("perigo")} !w-auto min-h-11 px-3`} onClick={acoes.onRemoverPergunta}>
                  Sim, remover a pergunta {numero}
                </button>
                <button type="button" className={BOTAO} onClick={() => setConfirmando(false)}>
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </fieldset>
  );
}

/** O id do campo que a pessoa deve corrigir para cada `campo` do banco (o resumo de erros leva até ele). */
export function idDoCampoComErro(pergunta: number, campo: string): string {
  if (campo === "imagem") return `${idDoCampo(pergunta, "imagem")}-descricao`;
  const imagem = /^imagem:(\d)$/.exec(campo);
  if (imagem) return `${idDoCampo(pergunta, `imagem-${imagem[1]}`)}-descricao`;
  if (campo.startsWith("alternativa") || campo.startsWith("repetida")) return idDoCampo(pergunta, `alt-${campo.split(":")[1]}`);
  if (campo === "correta" || campo === "alternativas") return idDoCampo(pergunta, "enunciado");
  return idDoCampo(pergunta, campo);
}
