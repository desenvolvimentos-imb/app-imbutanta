// A orquestração do botão Salvar quando o quiz tem imagens NOVAS (escolhidas agora, ainda só no navegador), no molde de
// `src/lib/estudos/salvar-cliente.ts`: cada imagem sobe numa chamada própria (uma por vez, na ordem da tela), e só quando TODAS
// subiram o quiz é salvo, com os ids que o servidor deu. Assim nenhuma chamada carrega várias imagens (cabe no limite de corpo
// da requisição) e uma falha no meio não perde nada: o que já subiu fica em `enviadas` e a nova tentativa NÃO reenvia. As
// ações entram por parâmetro (`acoes`), o que deixa a lógica testável sem navegador nem servidor.
import { imagensDoQuiz, paraSalvar, trocarIdsDasImagens, type EditorQuiz } from "@/lib/quiz/editor";
import type { ImagemQuizLocal } from "@/lib/quiz/imagem";
import type { ResultadoAcaoQuiz } from "@/lib/quiz/resultado-acao";

export const MENSAGEM_SEM_CONEXAO =
  "Não foi possível falar com o servidor agora. O que você escreveu continua na tela: confira a conexão e tente de novo.";

export type AcoesDoSalvarQuiz = {
  enviarImagem: (dados: ImagemQuizLocal) => Promise<ResultadoAcaoQuiz<{ id: string }>>;
  salvarQuiz: (perguntas: ReturnType<typeof paraSalvar>) => Promise<ResultadoAcaoQuiz<{ quizId: string }>>;
};

/** `enviadas`: id local -> id dado pelo servidor, para a próxima tentativa não reenviar. */
export type ResultadoSalvarQuiz = ResultadoAcaoQuiz<{ quizId: string }> & { enviadas: Record<string, string> };

export async function salvarQuizComImagens(args: {
  quiz: EditorQuiz;
  /** Imagens novas, por id local. */
  locais: Record<string, ImagemQuizLocal>;
  /** O que já subiu numa tentativa anterior (id local -> id do servidor). */
  enviadas: Record<string, string>;
  acoes: AcoesDoSalvarQuiz;
}): Promise<ResultadoSalvarQuiz> {
  const { quiz, locais, acoes } = args;
  let mapa = { ...args.enviadas };
  let reenviou = false;

  for (;;) {
    for (const imagem of imagensDoQuiz(quiz)) {
      const local = locais[imagem.id];
      if (!local || mapa[imagem.id]) continue;
      let resposta: ResultadoAcaoQuiz<{ id: string }>;
      try {
        resposta = await acoes.enviarImagem(local);
      } catch {
        return { ok: false, erro: MENSAGEM_SEM_CONEXAO, codigo: "rede", enviadas: mapa };
      }
      if (!resposta.ok) return { ...resposta, enviadas: mapa };
      mapa = { ...mapa, [imagem.id]: resposta.id };
    }

    let resposta: ResultadoAcaoQuiz<{ quizId: string }>;
    try {
      resposta = await acoes.salvarQuiz(paraSalvar(trocarIdsDasImagens(quiz, mapa)));
    } catch {
      return { ok: false, erro: MENSAGEM_SEM_CONEXAO, codigo: "rede", enviadas: mapa };
    }
    // Uma imagem pendente expirou (ou foi limpa): reenvia as novas UMA vez e tenta de novo; se repetir, devolve o erro.
    if (!resposta.ok && resposta.codigo === "imagem_nao_encontrada" && !reenviou && Object.keys(locais).length > 0) {
      reenviou = true;
      mapa = {};
      continue;
    }
    return { ...resposta, enviadas: mapa };
  }
}
