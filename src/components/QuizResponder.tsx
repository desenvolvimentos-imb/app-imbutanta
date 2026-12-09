"use client";
// Responder o quiz: uma pergunta por vez, progresso em texto, voltar e mudar a resposta, revisar e enviar. Componente de
// CLIENTE, o mesmo do leitor e da prévia (`modo`). As respostas em andamento ficam no aparelho (só ids), a cada toque, e
// o envio usa sempre o MESMO identificador de tentativa até dar certo (reenviar conta uma vez só).
import { useEffect, useRef, useState } from "react";
import { BotaoAmpliarImagem, ImagemDaPergunta, ImagemQuiz } from "@/components/ImagemQuiz";
import { ResultadoQuiz } from "@/components/ResultadoQuiz";
import type { RespostaEnvio, ResultadoTentativa } from "@/app/(app)/estudos/[id]/quiz/acoes";
import type { PerguntaParaResponder } from "@/lib/quiz/consultas";
import { urlDaImagem } from "@/lib/quiz/imagem-leitor";
import { textoFaltam } from "@/lib/quiz/pontuacao";
import { disponivel, gravarRascunho, lerRascunho, limpar } from "@/lib/quiz/rascunho-local";
import type { RespostaQuiz } from "@/lib/quiz/validacao";

type Fase = "respondendo" | "revisando" | "enviando" | "resultado";

const BOTAO_PRIMARIO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";
const BOTAO_SECUNDARIO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";

export function QuizResponder({
  estudoId,
  quizId,
  versao,
  pessoaId,
  perguntas,
  modo = "leitor",
  enviar,
  voltarHref,
  voltarTexto,
}: {
  estudoId: string;
  quizId: string;
  versao: string;
  pessoaId: string;
  perguntas: PerguntaParaResponder[];
  modo?: "leitor" | "previa";
  /** Já com quiz, versão e estudo ligados; recebe só a tentativa e as respostas. */
  enviar: (tentativaId: string, respostas: RespostaQuiz[]) => Promise<RespostaEnvio>;
  voltarHref?: string;
  voltarTexto?: string;
}) {
  const [fase, setFase] = useState<Fase>("respondendo");
  const [indice, setIndice] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [tentativaId, setTentativaId] = useState<string | null>(null);
  const [erro, setErro] = useState<{ texto: string; codigo?: string } | null>(null);
  const [resultado, setResultado] = useState<ResultadoTentativa | null>(null);
  const [recuperado, setRecuperado] = useState(false);
  const [semArmazenamento, setSemArmazenamento] = useState(false);
  const enunciado = useRef<HTMLLegendElement>(null);
  const guardar = modo === "leitor";

  // Recupera o rascunho do aparelho (só existe no navegador, por isso depois da primeira pintura).
  useEffect(() => {
    if (!guardar) return;
    const restaurar = () => {
      if (!disponivel()) {
        setSemArmazenamento(true);
        return;
      }
      const r = lerRascunho(pessoaId, quizId, versao);
      if (!r) return;
      const validas = r.respostas.filter((x) =>
        perguntas.some((p) => p.id === x.pergunta_id && p.alternativas.some((a) => a.id === x.alternativa_id)),
      );
      setRespostas(Object.fromEntries(validas.map((x) => [x.pergunta_id, x.alternativa_id])));
      setTentativaId(r.tentativaId);
      setIndice(Math.min(Math.max(r.indice, 0), perguntas.length - 1));
      if (validas.length > 0) setRecuperado(true);
    };
    const t = setTimeout(restaurar, 0);
    return () => clearTimeout(t);
  }, [guardar, pessoaId, quizId, versao, perguntas]);

  // Só a imagem da pergunta na tela é pedida junto com ela; a da SEGUINTE é só pré-carregada, depois de o texto da atual ser pintado
  // (RF-014, RF-021). O endereço pré-carregado é o mesmo que a próxima tela usa (pergunta: leitura; alternativas: miniatura).
  useEffect(() => {
    const seguinte = perguntas[indice + 1];
    if (!seguinte || fase !== "respondendo") return;
    const t = setTimeout(() => {
      if (seguinte.imagem) new Image().src = urlDaImagem(estudoId, seguinte.imagem.id, "leitura");
      for (const a of seguinte.alternativas) if (a.imagem) new Image().src = urlDaImagem(estudoId, a.imagem.id, "miniatura");
    }, 0);
    return () => clearTimeout(t);
  }, [estudoId, indice, perguntas, fase]);

  const lista = (r: Record<string, string>): RespostaQuiz[] =>
    perguntas.filter((p) => r[p.id]).map((p) => ({ pergunta_id: p.id, alternativa_id: r[p.id] }));

  const persistir = (r: Record<string, string>, i: number, t: string) => {
    if (guardar)
      gravarRascunho(pessoaId, quizId, {
        versao,
        tentativaId: t,
        respostas: lista(r),
        indice: i,
      });
  };

  const marcar = (perguntaId: string, alternativaId: string) => {
    const t = tentativaId ?? crypto.randomUUID();
    if (!tentativaId) setTentativaId(t);
    const novo = { ...respostas, [perguntaId]: alternativaId };
    setRespostas(novo);
    persistir(novo, indice, t);
  };

  const ir = (i: number) => {
    setIndice(i);
    setFase("respondendo");
    if (tentativaId) persistir(respostas, i, tentativaId);
    setTimeout(() => enunciado.current?.focus(), 0);
  };

  const faltam = perguntas.map((p, i) => (respostas[p.id] ? 0 : i + 1)).filter((n) => n > 0);

  const enviarAgora = async () => {
    if (faltam.length > 0) return;
    const t = tentativaId ?? crypto.randomUUID();
    if (!tentativaId) setTentativaId(t);
    setFase("enviando");
    setErro(null);
    let r: RespostaEnvio;
    try {
      r = await enviar(t, lista(respostas));
    } catch {
      // Falha de conexão: as respostas ficam e o MESMO identificador volta no "Tentar de novo".
      r = {
        ok: false,
        erro: 'Não foi possível enviar agora. Suas respostas continuam aqui; toque em "Tentar de novo".',
        codigo: "rede",
      };
    }
    if (r.ok) {
      if (guardar) limpar(pessoaId, quizId);
      setResultado(r);
      setFase("resultado");
      return;
    }
    setErro({ texto: r.erro, codigo: r.codigo });
    setFase("revisando");
  };

  const recomecar = () => {
    if (guardar) limpar(pessoaId, quizId);
    setRespostas({});
    setTentativaId(null);
    setIndice(0);
    setErro(null);
    setResultado(null);
    setRecuperado(false);
    setFase("respondendo");
  };

  if (fase === "resultado" && resultado) {
    return (
      <ResultadoQuiz
        perguntas={perguntas}
        itens={resultado.itens}
        acertos={resultado.acertos}
        total={resultado.total}
        estudoId={estudoId}
        onRefazer={recomecar}
        voltarHref={voltarHref}
        voltarTexto={voltarTexto}
      />
    );
  }

  const pergunta = perguntas[indice];
  const ultima = indice === perguntas.length - 1;
  const mudou = erro?.codigo === "quiz_mudou";
  const semAcesso = erro?.codigo === "sem_permissao";
  const podeTentarDeNovo = erro && !mudou && !semAcesso && erro.codigo !== "invalido" && erro.codigo !== "tentativa_invalida";

  return (
    <section className="flex flex-col gap-4" data-testid="quiz-responder">
      {modo === "previa" && (
        <p
          role="status"
          className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950"
          data-testid="faixa-previa-quiz"
        >
          Prévia: esta tentativa não é contada. É assim que o leitor vê o quiz.
        </p>
      )}
      {recuperado && fase === "respondendo" && (
        <p role="status" className="rounded-lg border border-blue-900 bg-blue-50 p-3 text-base text-blue-950">
          Recuperamos as respostas que você já tinha marcado neste aparelho.
        </p>
      )}
      {semArmazenamento && (
        <p className="text-sm text-slate-700">
          Este aparelho não guarda as respostas em andamento: se fechar a tela, será preciso recomeçar.
        </p>
      )}

      {erro && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border-2 border-red-800 bg-red-50 p-3 text-base text-red-950"
          data-testid="erro-quiz"
        >
          <p>{erro.texto}</p>
          {mudou && (
            <button type="button" className={BOTAO_PRIMARIO} onClick={() => window.location.reload()}>
              Começar de novo
            </button>
          )}
          {podeTentarDeNovo && (
            <button type="button" className={BOTAO_PRIMARIO} onClick={enviarAgora}>
              Tentar de novo
            </button>
          )}
        </div>
      )}
      {fase !== "respondendo" ? (
        <div className="flex flex-col gap-4" data-testid="revisao-quiz">
          <h1 className="text-2xl font-bold text-blue-950">Revisar e enviar</h1>
          <ul className="flex flex-col gap-2">
            {perguntas.map((p, i) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-400 p-2">
                <span className="text-base text-slate-900">
                  Pergunta {i + 1}: {respostas[p.id] ? "Respondida" : "Sem resposta"}
                </span>
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-3 text-base font-semibold text-blue-900 underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
                  onClick={() => ir(i)}
                >
                  Ir para a pergunta {i + 1}
                </button>
              </li>
            ))}
          </ul>
          {faltam.length > 0 && (
            <p role="status" className="text-base font-semibold text-red-900" data-testid="faltam">
              {textoFaltam(faltam)}
            </p>
          )}
          <button type="button" className={BOTAO_PRIMARIO} disabled={faltam.length > 0 || fase === "enviando"} onClick={enviarAgora}>
            {fase === "enviando" ? "Enviando…" : "Enviar"}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold text-blue-950">Quiz</h1>
          <div className="flex flex-col gap-1">
            <p aria-live="polite" className="text-base font-semibold text-slate-900" data-testid="progresso-quiz">
              Pergunta {indice + 1} de {perguntas.length}
            </p>
            <div
              role="progressbar"
              aria-label="Progresso do quiz"
              aria-valuemin={1}
              aria-valuemax={perguntas.length}
              aria-valuenow={indice + 1}
              className="h-2 w-full overflow-hidden rounded bg-slate-300"
            >
              <div className="h-full bg-blue-900" style={{ width: `${((indice + 1) / perguntas.length) * 100}%` }} />
            </div>
          </div>

          <fieldset
            className={`flex flex-col gap-3 ${pergunta.imagem ? "lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6" : ""}`}
            key={pergunta.id}
          >
            <legend ref={enunciado} tabIndex={-1} className="mb-2 lg:col-span-2 text-xl font-bold text-blue-950 focus:outline-none">
              {pergunta.enunciado}
            </legend>
            {pergunta.imagem && <ImagemDaPergunta estudoId={estudoId} imagem={pergunta.imagem} />}
            <div className="flex flex-col gap-3">
              {pergunta.alternativas.map((a, m) => {
                const rotulo = (
                  <label
                    key={a.id}
                    className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg border-2 border-slate-500 p-3 text-lg text-slate-900 has-[:checked]:border-blue-900 has-[:checked]:bg-blue-50 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-700"
                  >
                    <input
                      type="radio"
                      name={`pergunta-${pergunta.id}`}
                      value={a.id}
                      checked={respostas[pergunta.id] === a.id}
                      onChange={() => marcar(pergunta.id, a.id)}
                      className="size-6 shrink-0 accent-blue-900"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-2">
                      <span className="break-words">{a.texto}</span>
                      {a.imagem && <ImagemQuiz estudoId={estudoId} imagem={a.imagem} tamanho="miniatura" classe="!w-48" />}
                    </span>
                  </label>
                );
                // Alternativa com imagem: o rótulo continua cobrindo a alternativa inteira (um toque marca) e ampliar é um botão
                // SEPARADO, irmão do rótulo: tocar nele não marca nem desmarca a alternativa (RF-017).
                return a.imagem ? (
                  <div key={a.id} className="flex flex-col items-start gap-2" data-testid="alternativa-com-imagem">
                    {rotulo}
                    <BotaoAmpliarImagem estudoId={estudoId} imagem={a.imagem} rotulo={`da alternativa ${m + 1}`} />
                  </div>
                ) : (
                  rotulo
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-3">
            {ultima ? (
              <button type="button" className={BOTAO_PRIMARIO} onClick={() => setFase("revisando")}>
                Revisar e enviar
              </button>
            ) : (
              <button type="button" className={BOTAO_PRIMARIO} onClick={() => ir(indice + 1)}>
                Próxima
              </button>
            )}
            {indice > 0 && (
              <button type="button" className={BOTAO_SECUNDARIO} onClick={() => ir(indice - 1)}>
                Anterior
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
