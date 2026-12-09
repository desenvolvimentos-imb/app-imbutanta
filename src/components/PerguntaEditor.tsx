"use client";
// Uma pergunta no editor, em cartão numerado: enunciado com contador, alternativas (campo, "Esta é a correta", Subir, Descer,
// Remover), explicação opcional e os botões da pergunta. Rótulos SEMPRE visíveis (nunca só placeholder); erro junto do campo,
// ligado por `aria-describedby`. Componente "burro": quem decide é o `EditorQuiz`.
import { useState } from "react";
import { CampoImagemQuiz } from "@/components/CampoImagemQuiz";
import type { EditorPergunta, ImagemEditor } from "@/lib/quiz/editor";
import { podeAdicionarAlternativa } from "@/lib/quiz/editor";
import { MAX_ALTERNATIVA, MAX_ENUNCIADO, MAX_EXPLICACAO, MIN_ALTERNATIVAS } from "@/lib/quiz/limites";

const BOTAO =
  "inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-slate-500 bg-white px-3 text-base font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-50";
const CAMPO =
  "w-full rounded-lg border-2 border-slate-500 bg-white p-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 read-only:bg-slate-100";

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
  const classeErro = "border-red-800";

  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border-2 border-slate-400 p-3" data-testid="pergunta-editor">
      <legend className="px-1 text-lg font-bold text-blue-950">Pergunta {numero}</legend>

      {mensagemDoProblema && (
        <p id={idDoCampo(numero, "erro")} role="alert" className="text-base font-semibold text-red-900" data-testid="erro-campo">
          {mensagemDoProblema}
        </p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor={idDoCampo(numero, "enunciado")} className="text-base font-semibold text-slate-900">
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
        <p className="text-sm text-slate-700" aria-live="off">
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
            <div key={a.id} className="flex flex-col gap-2 rounded-lg border border-slate-300 p-2" data-testid="alternativa-editor">
              <label htmlFor={idDoCampo(numero, `alt-${pos}`)} className="text-base font-semibold text-slate-900">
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
              <p className="text-sm text-slate-700">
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
              <label className="flex min-h-11 items-center gap-3 text-base text-slate-900">
                <input
                  type="radio"
                  name={`correta-${pergunta.id}`}
                  checked={marcada}
                  disabled={somenteLeitura}
                  onChange={() => acoes.onCorreta(a.id)}
                  className="size-6 accent-blue-900"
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
        <p className="text-sm text-slate-700">Esta pergunta já tem o máximo de alternativas.</p>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor={idDoCampo(numero, "explicacao")} className="text-base font-semibold text-slate-900">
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
        <p className="text-sm text-slate-700">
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
            <div role="alertdialog" aria-label={`Remover a pergunta ${numero}?`} className="flex w-full flex-col gap-2 rounded-lg border-2 border-red-800 bg-red-50 p-3">
              <p className="text-base text-red-950">Remover a pergunta {numero}? O que foi escrito nela será perdido.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={`${BOTAO} border-red-800 bg-red-800 text-white hover:bg-red-700`} onClick={acoes.onRemoverPergunta}>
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
