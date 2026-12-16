// Tradução dos erros do banco para as telas do quiz. Alguns códigos já existiam em outras funcionalidades com texto de
// outro assunto (`nao_encontrado` falava de pessoa, `transicao_invalida` de conta...); aqui ganham o texto certo, e o
// resto segue `traduzirErro`. Nunca mostra texto técnico cru. Contrato: specs/011-quiz-estudos/contracts/rotas.md.
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import {
  MAX_ALTERNATIVA,
  MAX_ALTERNATIVAS,
  MAX_DESCRICAO_IMAGEM,
  MAX_ENUNCIADO,
  MAX_EXPLICACAO,
  MAX_IMAGENS_QUIZ,
  MAX_PERGUNTAS,
} from "@/lib/quiz/limites";

type ErroLike = { code?: string; message?: string; status?: number; details?: string } | Error | null | undefined;

/** Em que situação o erro apareceu: no envio de uma tentativa, `sem_permissao` quer dizer "perdeu o acesso". */
export type ContextoErroQuiz = "envio";

/** O que o banco informa em `quiz_invalido`: a pergunta (0 = o quiz todo) e o campo. */
export type DetalheQuiz = { pergunta: number; campo: string };

const CAMPO_VALIDO = /^(quiz|enunciado|explicacao|alternativas|correta|imagem|alternativa:\d|repetida:\d|imagem:\d)$/;

/** Lê `pergunta=3;campo=enunciado`. Qualquer outra forma devolve `null` (o texto vem do banco, mas nunca é mostrado cru). */
export function lerDetalheQuizInvalido(details: string | undefined | null): DetalheQuiz | null {
  const m = /^pergunta=(\d{1,2});campo=(.+)$/.exec(details ?? "");
  if (!m || !CAMPO_VALIDO.test(m[2])) return null;
  return { pergunta: Number(m[1]), campo: m[2] };
}

/** A mensagem de um problema de completude (usada pelo banco, pelo editor e pelos testes: um texto só). */
export function mensagemQuizInvalido(pergunta: number, campo: string): string {
  if (campo === "quiz") return "Adicione ao menos uma pergunta.";
  const prefixo = `Pergunta ${pergunta}: `;
  if (campo === "enunciado") return `${prefixo}falta o enunciado.`;
  if (campo === "alternativas") return `${prefixo}informe ao menos duas alternativas.`;
  if (campo === "correta") return `${prefixo}marque a alternativa correta.`;
  if (campo === "imagem") return `${prefixo}a imagem da pergunta precisa de uma descrição (ela serve a quem usa leitor de tela).`;
  const img = /^imagem:(\d)$/.exec(campo);
  if (img) return `${prefixo}a imagem da alternativa ${img[1]} precisa de uma descrição (ela serve a quem usa leitor de tela).`;
  const alt = /^(alternativa|repetida):(\d)$/.exec(campo);
  if (alt?.[1] === "alternativa") return `${prefixo}a alternativa ${alt[2]} está vazia.`;
  if (alt?.[1] === "repetida") return `${prefixo}a alternativa ${alt[2]} repete outra alternativa.`;
  return "O quiz não está completo.";
}

function mensagemTextoLongo(d: DetalheQuiz | null): string {
  if (!d) return "O texto passou do tamanho máximo permitido.";
  const prefixo = `Pergunta ${d.pergunta}: `;
  if (d.campo === "enunciado") return `${prefixo}o enunciado pode ter no máximo ${MAX_ENUNCIADO} caracteres.`;
  if (d.campo === "explicacao") return `${prefixo}a explicação pode ter no máximo ${MAX_EXPLICACAO} caracteres.`;
  if (d.campo === "imagem") return `${prefixo}a descrição da imagem pode ter no máximo ${MAX_DESCRICAO_IMAGEM} caracteres.`;
  const img = /^imagem:(\d)$/.exec(d.campo);
  if (img) return `${prefixo}a descrição da imagem da alternativa ${img[1]} pode ter no máximo ${MAX_DESCRICAO_IMAGEM} caracteres.`;
  const alt = /^alternativa:(\d)$/.exec(d.campo);
  if (alt) return `${prefixo}a alternativa ${alt[1]} pode ter no máximo ${MAX_ALTERNATIVA} caracteres.`;
  return "O texto passou do tamanho máximo permitido.";
}

const PROPRIAS: Record<string, string> = {
  // Histórico de atividades (029): o registro falhou, então a ação inteira foi desfeita.
  historico_falhou: "Não foi possível registrar esta ação no histórico, então ela não foi feita. Tente de novo.",
  nao_encontrado: "Quiz não encontrado.",
  transicao_invalida: "Esta ação não é possível na situação atual do quiz.",
  ministerio_inativo: "O ministério está desativado; reative-o para publicar o quiz.",
  quiz_mudou:
    "Este quiz foi alterado enquanto você respondia. Suas respostas não foram contadas. Você pode começar de novo.",
  quiz_publicado: "Volte o quiz a rascunho para editar as perguntas.",
  limite_perguntas: `Um quiz pode ter no máximo ${MAX_PERGUNTAS} perguntas.`,
  limite_alternativas: `Cada pergunta pode ter no máximo ${MAX_ALTERNATIVAS} alternativas.`,
  limite_imagens: `Um quiz pode ter no máximo ${MAX_IMAGENS_QUIZ} imagens (uma por pergunta e uma por alternativa). Remova uma imagem para acrescentar outra.`,
  imagem_invalida: "Esta imagem não pôde ser aceita. Escolha outra (JPEG, PNG ou WebP) e tente de novo.",
  imagem_nao_encontrada: "Uma das imagens não está mais guardada no servidor. Toque em Salvar de novo para enviá-la outra vez.",
  limite_pendentes: "Há imagens demais esperando para serem salvas. Salve o rascunho e tente de novo em alguns minutos.",
  respostas_incompletas: "Faltam responder algumas perguntas.",
  resposta_invalida: "Uma das respostas não é válida. Comece o quiz de novo.",
  tentativa_invalida: "Não foi possível enviar esta tentativa. Comece o quiz de novo.",
};

export function traduzirErroQuiz(erro: ErroLike, contexto?: ContextoErroQuiz): string {
  const e = erro as { message?: string; details?: string } | null | undefined;
  const codigo = e?.message;
  if (codigo === "sem_permissao" && contexto === "envio") {
    return "Você não tem mais acesso a este estudo. Suas respostas não foram guardadas.";
  }
  if (codigo === "quiz_invalido") {
    const d = lerDetalheQuizInvalido(e?.details);
    return d ? mensagemQuizInvalido(d.pergunta, d.campo) : "O quiz não está completo.";
  }
  if (codigo === "descricao_obrigatoria") {
    const d = lerDetalheQuizInvalido(e?.details);
    return d ? mensagemQuizInvalido(d.pergunta, d.campo) : "Toda imagem precisa de uma descrição, que serve a quem usa leitor de tela.";
  }
  if (codigo === "texto_muito_longo") return mensagemTextoLongo(lerDetalheQuizInvalido(e?.details));
  if (codigo && PROPRIAS[codigo]) return PROPRIAS[codigo];
  return traduzirErro(erro as Parameters<typeof traduzirErro>[0]);
}
