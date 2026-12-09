"use client";
// O editor do quiz (cliente): estado em memória, salvar rascunho, publicar, prévia e aviso ao sair. TUDO o que a pessoa escreveu
// fica na tela, mesmo se o salvamento falhar (nada é descartado). Quiz publicado é só leitura. A regra de verdade (completude,
// quem pode, versão) é do banco; `validarParaPublicar` só adianta o aviso, com as mesmas regras.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AvisoSair } from "@/components/AvisoSair";
import { idDoCampoComErro, PerguntaEditor } from "@/components/PerguntaEditor";
import { enviarImagemQuiz, mudarEstadoQuiz, salvarQuiz } from "@/app/(app)/estudos/gerenciar/[id]/quiz/acoes";
import {
  adicionarAlternativa,
  adicionarPergunta,
  contarImagens,
  definirImagemAlternativa,
  definirImagemPergunta,
  marcarCorreta,
  mudarDescricaoImagem,
  podeAdicionarImagem,
  primeiraImagemSemDescricao,
  trocarIdsDasImagens,
  type ImagemEditor,
  moverAlternativa,
  moverPergunta,
  podeAdicionarPergunta,
  proximoEstado,
  removerAlternativa,
  removerPergunta,
  temAlteracoes,
  validarParaPublicar,
  type EditorQuiz as Quiz,
  type SituacaoDoQuiz,
} from "@/lib/quiz/editor";
import { mensagemQuizInvalido } from "@/lib/quiz/erros";
import { prepararImagemQuiz, type ImagemQuizLocal } from "@/lib/quiz/imagem";
import { urlDaImagem } from "@/lib/quiz/imagem-leitor";
import { MAX_IMAGENS_QUIZ, MAX_PERGUNTAS } from "@/lib/quiz/limites";
import { salvarQuizComImagens } from "@/lib/quiz/salvar-cliente";

const BOTAO_PRIMARIO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";
const BOTAO_SECUNDARIO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";

const MSG_SEM_CONEXAO =
  "Não foi possível falar com o servidor agora. O que você escreveu continua na tela: confira a conexão e tente de novo.";

type Problema = { pergunta: number; campo: string; mensagem: string };

export function EditorQuiz({
  estudoId,
  inicial,
  situacao,
  existe,
}: {
  estudoId: string;
  inicial: Quiz;
  situacao: SituacaoDoQuiz | null;
  /** O quiz já está salvo no banco (não é o quiz novo, ainda só na tela). */
  existe: boolean;
}) {
  const router = useRouter();
  const [quiz, setQuiz] = useState<Quiz>(inicial);
  const [salvo, setSalvo] = useState<Quiz>(inicial);
  const [jaExiste, setJaExiste] = useState(existe);
  const [ocupado, setOcupado] = useState(false);
  const [problema, setProblema] = useState<Problema | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pedindoSalvarPrevia, setPedindoSalvarPrevia] = useState(false);
  const resumo = useRef<HTMLDivElement>(null);
  // Imagens NOVAS (escolhidas agora, só no navegador): os arquivos já reduzidos, o endereço local da miniatura e o que já subiu numa
  // tentativa anterior de salvar. Ficam em refs porque não mudam o desenho sozinhas (o que muda a tela é `quiz`).
  const locais = useRef<Record<string, ImagemQuizLocal>>({});
  const previas = useRef<Record<string, string>>({});
  const enviadas = useRef<Record<string, string>>({});
  useEffect(() => {
    const urls = previas.current;
    return () => {
      for (const url of Object.values(urls)) URL.revokeObjectURL(url);
    };
  }, []);

  const somenteLeitura = proximoEstado(situacao, "editar") === "somente-leitura";
  const alterado = !somenteLeitura && temAlteracoes(salvo, quiz);
  const mudar = (f: (q: Quiz) => Quiz) => {
    setQuiz(f);
    setProblema(null);
    setAviso(null);
  };

  function mostrarProblema(p: Problema) {
    setProblema(p);
    setTimeout(() => resumo.current?.focus(), 0);
  }

  /** Salva o rascunho. Devolve `true` se salvou. Em falha, mostra a mensagem e mantém TUDO na tela. */
  async function gravar(): Promise<boolean> {
    setErroGeral(null);
    // Uma imagem nunca é aceita sem descrição (RF-002): aponta a pergunta e o campo antes de ir ao servidor.
    const semDescricao = primeiraImagemSemDescricao(quiz);
    if (semDescricao) {
      mostrarProblema(semDescricao);
      return false;
    }
    // As imagens novas sobem uma por vez e só então o quiz é salvo; qualquer falha mantém TUDO na tela e o quiz como estava.
    const r = await salvarQuizComImagens({
      quiz,
      locais: locais.current,
      enviadas: enviadas.current,
      acoes: {
        enviarImagem: (dados) => {
          const formulario = new FormData();
          formulario.set("largura", String(dados.largura));
          formulario.set("altura", String(dados.altura));
          formulario.set("leitura", dados.leitura, "leitura.jpg");
          formulario.set("miniatura", dados.miniatura, "miniatura.jpg");
          return enviarImagemQuiz(estudoId, formulario);
        },
        salvarQuiz: (perguntas) => salvarQuiz(estudoId, perguntas),
      },
    });
    enviadas.current = r.enviadas;
    if (!r.ok) {
      if (r.pergunta !== undefined && r.campo) mostrarProblema({ pergunta: r.pergunta, campo: r.campo, mensagem: r.erro });
      else setErroGeral(r.erro);
      return false;
    }
    // Salvou: as imagens novas passam a ter o id do servidor (a miniatura local segue valendo, sem piscar).
    for (const [local, servidor] of Object.entries(r.enviadas)) {
      if (previas.current[local]) previas.current[servidor] = previas.current[local];
    }
    const salvoAgora = trocarIdsDasImagens(quiz, r.enviadas);
    locais.current = {};
    enviadas.current = {};
    setQuiz(salvoAgora);
    setSalvo(salvoAgora);
    setJaExiste(true);
    return true;
  }

  async function aoSalvar() {
    setOcupado(true);
    setAviso(null);
    setProblema(null);
    const ok = await gravar();
    if (ok) setAviso("Rascunho salvo.");
    setOcupado(false);
  }

  async function aoPublicar() {
    setAviso(null);
    setErroGeral(null);
    const antes = validarParaPublicar(quiz);
    if (antes) {
      mostrarProblema(antes);
      return;
    }
    setOcupado(true);
    setProblema(null);
    if (await gravar()) {
      let r: Awaited<ReturnType<typeof mudarEstadoQuiz>>;
      try {
        r = await mudarEstadoQuiz(estudoId, "publicar");
      } catch {
        setErroGeral(MSG_SEM_CONEXAO);
        setOcupado(false);
        return;
      }
      if (r.ok) {
        router.replace(`/estudos/gerenciar/${estudoId}?aviso=quiz-publicado`);
        router.refresh();
        return;
      }
      if (r.pergunta !== undefined && r.campo) mostrarProblema({ pergunta: r.pergunta, campo: r.campo, mensagem: r.erro });
      else setErroGeral(r.erro);
    }
    setOcupado(false);
  }

  async function aoAbrirPrevia(salvarAntes: boolean) {
    setPedindoSalvarPrevia(false);
    if (salvarAntes) {
      setOcupado(true);
      const ok = await gravar();
      setOcupado(false);
      if (!ok) return;
    }
    router.push(`/estudos/gerenciar/${estudoId}/quiz/previa`);
  }

  /** Escolhida uma imagem: confere, reduz e coloca na pergunta ou na alternativa. Devolve a recusa (o resto da tela não muda). */
  async function escolherImagem(perguntaId: string, alternativaId: string | null, arquivo: File): Promise<string | null> {
    const r = await prepararImagemQuiz(arquivo);
    if (!r.ok) return r.mensagem;
    const id = crypto.randomUUID();
    locais.current[id] = r.imagem;
    previas.current[id] = URL.createObjectURL(r.imagem.miniatura);
    // Imagem trocada recomeça SEM descrição: a anterior descrevia outra coisa.
    const nova: ImagemEditor = { id, descricao: "", largura: r.imagem.largura, altura: r.imagem.altura };
    mudar((q) => (alternativaId ? definirImagemAlternativa(q, perguntaId, alternativaId, nova) : definirImagemPergunta(q, perguntaId, nova)));
    return null;
  }
  const urlMiniatura = (imagem: ImagemEditor) => previas.current[imagem.id] ?? urlDaImagem(estudoId, imagem.id, "miniatura");
  const imagensNoQuiz = contarImagens(quiz);

  const previaDisponivel = jaExiste && !somenteLeitura;
  const problemasNaTela = problema ? [problema] : [];

  return (
    <div className="flex flex-col gap-4" data-testid="editor-quiz">
      <AvisoSair alterado={alterado} />

      <p className="text-base text-slate-800" data-testid="estado-quiz">
        Estado do quiz: <strong>{situacao === "publicado" ? "Publicado" : "Rascunho"}</strong>
      </p>
      {somenteLeitura && (
        <p role="status" className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950">
          Para editar, volte o quiz a rascunho.
        </p>
      )}
      <p className="text-sm text-slate-700" data-testid="limites-imagens">
        Imagens: até {MAX_IMAGENS_QUIZ} por quiz (agora {imagensNoQuiz}), uma por pergunta e uma por alternativa, em JPEG, PNG ou WebP de até 10 MB. O app
        reduz o tamanho antes de guardar. Toda imagem precisa de uma descrição. Fotos de pessoas, principalmente de crianças, só devem ser enviadas com
        autorização.
      </p>
      <p className="text-sm text-slate-700">
        Evite dados pessoais de membros nos textos. O quiz não mostra quem acertou ou errou: o resumo só aparece quando ao menos 3 pessoas responderam.
      </p>

      {problemasNaTela.length > 0 && (
        <div ref={resumo} tabIndex={-1} role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-3 text-base text-red-950 focus:outline-3 focus:outline-blue-700" data-testid="resumo-erros">
          <p className="font-semibold">Não foi possível continuar:</p>
          <ul className="mt-1 list-disc pl-5">
            {problemasNaTela.map((p) => (
              <li key={`${p.pergunta}-${p.campo}`}>
                {p.pergunta > 0 ? (
                  <a className="underline" href={`#${idDoCampoComErro(p.pergunta, p.campo)}`}>
                    {p.mensagem || mensagemQuizInvalido(p.pergunta, p.campo)}
                  </a>
                ) : (
                  p.mensagem
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {erroGeral && (
        <p role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-3 text-base text-red-950" data-testid="erro-geral">
          {erroGeral}
        </p>
      )}
      {aviso && (
        <p role="status" className="rounded-lg border-2 border-green-800 bg-green-50 p-3 text-base text-green-950" data-testid="aviso-quiz">
          {aviso}
        </p>
      )}

      {quiz.map((p, i) => (
        <PerguntaEditor
          key={p.id}
          pergunta={p}
          numero={i + 1}
          total={quiz.length}
          somenteLeitura={somenteLeitura}
          campoComProblema={problema && problema.pergunta === i + 1 ? problema.campo : null}
          mensagemDoProblema={problema && problema.pergunta === i + 1 ? problema.mensagem : null}
          urlMiniatura={urlMiniatura}
          podeAdicionarImagem={podeAdicionarImagem(quiz)}
          acoes={{
            onEnunciado: (t) => mudar((q) => q.map((x) => (x.id === p.id ? { ...x, enunciado: t } : x))),
            onExplicacao: (t) => mudar((q) => q.map((x) => (x.id === p.id ? { ...x, explicacao: t } : x))),
            onAlternativa: (aid, t) =>
              mudar((q) => q.map((x) => (x.id === p.id ? { ...x, alternativas: x.alternativas.map((a) => (a.id === aid ? { ...a, texto: t } : a)) } : x))),
            onCorreta: (aid) => mudar((q) => marcarCorreta(q, p.id, aid)),
            onMoverAlternativa: (aid, s) => mudar((q) => moverAlternativa(q, p.id, aid, s)),
            onRemoverAlternativa: (aid) => mudar((q) => removerAlternativa(q, p.id, aid)),
            onAdicionarAlternativa: () => mudar((q) => adicionarAlternativa(q, p.id)),
            onMoverPergunta: (s) => mudar((q) => moverPergunta(q, p.id, s)),
            onRemoverPergunta: () => mudar((q) => removerPergunta(q, p.id)),
            onImagemPergunta: (arquivo) => escolherImagem(p.id, null, arquivo),
            onDescricaoImagemPergunta: (d) => mudar((q) => mudarDescricaoImagem(q, p.id, null, d)),
            onRemoverImagemPergunta: () => mudar((q) => definirImagemPergunta(q, p.id, null)),
            onImagemAlternativa: (aid, arquivo) => escolherImagem(p.id, aid, arquivo),
            onDescricaoImagemAlternativa: (aid, d) => mudar((q) => mudarDescricaoImagem(q, p.id, aid, d)),
            onRemoverImagemAlternativa: (aid) => mudar((q) => definirImagemAlternativa(q, p.id, aid, null)),
          }}
        />
      ))}

      {!somenteLeitura && (
        <div className="flex flex-col gap-2">
          {podeAdicionarPergunta(quiz) ? (
            <button type="button" className={BOTAO_SECUNDARIO} onClick={() => mudar((q) => adicionarPergunta(q))}>
              Adicionar pergunta
            </button>
          ) : (
            <p className="text-base text-slate-800" data-testid="limite-perguntas">
              Um quiz pode ter no máximo {MAX_PERGUNTAS} perguntas.
            </p>
          )}
        </div>
      )}

      {!somenteLeitura && (
        <div className="flex flex-col gap-3">
          <button type="button" className={BOTAO_PRIMARIO} disabled={ocupado} onClick={aoSalvar}>
            {ocupado ? "Aguarde…" : "Salvar rascunho"}
          </button>
          <button type="button" className={BOTAO_PRIMARIO} disabled={ocupado} onClick={aoPublicar}>
            Publicar
          </button>
          <button
            type="button"
            className={BOTAO_SECUNDARIO}
            disabled={ocupado || !previaDisponivel}
            onClick={() => (alterado ? setPedindoSalvarPrevia(true) : aoAbrirPrevia(false))}
          >
            Prévia
          </button>
          {!previaDisponivel && <p className="text-sm text-slate-700">Salve o rascunho para ver a prévia.</p>}
          {pedindoSalvarPrevia && (
            <div role="alertdialog" aria-label="Salvar antes da prévia?" className="flex flex-col gap-2 rounded-lg border-2 border-amber-800 bg-amber-50 p-3">
              <p className="text-base text-amber-950">Há alterações que ainda não foram salvas. A prévia mostra o quiz salvo.</p>
              <button type="button" className={BOTAO_PRIMARIO} onClick={() => aoAbrirPrevia(true)}>
                Salvar e abrir a prévia
              </button>
              <button type="button" className={BOTAO_SECUNDARIO} onClick={() => setPedindoSalvarPrevia(false)}>
                Continuar editando
              </button>
            </div>
          )}
        </div>
      )}
      {somenteLeitura && (
        <Link href={`/estudos/gerenciar/${estudoId}/quiz/previa`} className={BOTAO_SECUNDARIO}>
          Prévia
        </Link>
      )}

      <Link href={`/estudos/gerenciar/${estudoId}`} className="text-lg font-semibold text-blue-900 underline">
        Voltar ao estudo
      </Link>
    </div>
  );
}
