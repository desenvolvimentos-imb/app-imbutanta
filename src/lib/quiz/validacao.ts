// Validação da FORMA dos dados do quiz antes de chamar o banco. A regra final (completude, gabarito, limites, quem pode)
// também está no banco; aqui se barra lixo e se devolve uma mensagem em português. Texto vazio é VÁLIDO aqui: o rascunho
// pode estar incompleto, e a completude é conferida ao publicar (`editor.ts` na tela, `publicar_quiz` no banco).
// Contrato do JSON: specs/011-quiz-estudos/contracts/banco-rpc.md.
import { z } from "zod";
import type { Resultado } from "@/lib/auth/validacao";
import {
  MAX_ALTERNATIVA,
  MAX_ALTERNATIVAS,
  MAX_DESCRICAO_IMAGEM,
  MAX_ENUNCIADO,
  MAX_EXPLICACAO,
  MAX_IMAGENS_QUIZ,
  MAX_PERGUNTAS,
} from "@/lib/quiz/limites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ImagemQuiz = { id: string; descricao: string };
export type AlternativaQuiz = { id: string; texto: string; imagem?: ImagemQuiz | null };
export type PerguntaQuiz = {
  id: string;
  enunciado: string;
  imagem?: ImagemQuiz | null;
  explicacao: string | null;
  alternativas: AlternativaQuiz[];
  correta_id: string | null;
};
export type RespostaQuiz = { pergunta_id: string; alternativa_id: string };

const esquemaId = z.string("Identificador inválido.").regex(UUID, "Identificador inválido.");

// A imagem é opcional (o formato antigo, sem a chave, continua valendo). Só `id` e `descricao`: o resto o banco já tem.
const esquemaImagem = z.object({
  id: esquemaId,
  descricao: z.string("Descrição inválida.").trim(),
});

const esquemaAlternativa = z.object({
  id: esquemaId,
  texto: z.string("Texto inválido.").trim(),
  imagem: esquemaImagem.nullish(),
});

const esquemaPergunta = z.object({
  id: esquemaId,
  enunciado: z.string("Texto inválido.").trim(),
  imagem: esquemaImagem.nullish(),
  explicacao: z
    .string("Texto inválido.")
    .trim()
    .nullable()
    .transform((v) => (v === "" ? null : v)),
  alternativas: z.array(esquemaAlternativa, "Alternativas inválidas."),
  correta_id: esquemaId.nullable(),
});

const esquemaPerguntas = z.array(esquemaPergunta, "Quiz inválido.");

const esquemaRespostas = z
  .array(z.object({ pergunta_id: esquemaId, alternativa_id: esquemaId }), "Respostas inválidas.")
  .min(1, "Responda ao menos uma pergunta.")
  .max(MAX_PERGUNTAS, `Um quiz pode ter no máximo ${MAX_PERGUNTAS} perguntas.`)
  .refine((r) => new Set(r.map((x) => x.pergunta_id)).size === r.length, "Há mais de uma resposta para a mesma pergunta.");

function validar<T>(esquema: z.ZodType<T>, entrada: unknown): Resultado<T> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, valor: r.data };
  return { ok: false, mensagem: r.error.issues[0]?.message ?? "Dado inválido." };
}

export const validarId = (v: unknown) => validar(esquemaId, v);
export const validarRespostas = (v: unknown) => validar(esquemaRespostas, v);

/** Confere a forma de `salvar_quiz`: limites, ids únicos e `correta_id` entre as alternativas da própria pergunta. */
export function validarPerguntasParaSalvar(entrada: unknown): Resultado<PerguntaQuiz[]> {
  const base = validar(esquemaPerguntas, entrada);
  if (!base.ok) return base;
  const perguntas = base.valor;
  if (perguntas.length > MAX_PERGUNTAS) {
    return { ok: false, mensagem: `Um quiz pode ter no máximo ${MAX_PERGUNTAS} perguntas.` };
  }
  const ids = new Set<string>();
  const unico = (id: string) => (ids.has(id) ? false : (ids.add(id), true));
  const imagensVistas = new Set<string>();
  let totalImagens = 0;
  // Descrição de uma imagem: obrigatória (RF-002) e de até MAX_DESCRICAO_IMAGEM caracteres; id de imagem não se repete.
  const conferirImagem = (n: number, onde: string, imagem: ImagemQuiz | null | undefined): string | null => {
    if (!imagem) return null;
    totalImagens += 1;
    if (imagem.descricao === "") return `Pergunta ${n}: a imagem ${onde} precisa de uma descrição (ela serve a quem usa leitor de tela).`;
    if (imagem.descricao.length > MAX_DESCRICAO_IMAGEM) {
      return `Pergunta ${n}: a descrição da imagem ${onde} pode ter no máximo ${MAX_DESCRICAO_IMAGEM} caracteres.`;
    }
    if (imagensVistas.has(imagem.id)) return `Pergunta ${n}: a mesma imagem foi usada duas vezes. Escolha o arquivo de novo.`;
    imagensVistas.add(imagem.id);
    return null;
  };
  for (const [i, p] of perguntas.entries()) {
    const n = i + 1;
    if (!unico(p.id)) return { ok: false, mensagem: `Pergunta ${n}: identificador repetido.` };
    if (p.enunciado.length > MAX_ENUNCIADO) {
      return { ok: false, mensagem: `Pergunta ${n}: o enunciado pode ter no máximo ${MAX_ENUNCIADO} caracteres.` };
    }
    const erroImagemPergunta = conferirImagem(n, "da pergunta", p.imagem);
    if (erroImagemPergunta) return { ok: false, mensagem: erroImagemPergunta };
    if (p.explicacao && p.explicacao.length > MAX_EXPLICACAO) {
      return { ok: false, mensagem: `Pergunta ${n}: a explicação pode ter no máximo ${MAX_EXPLICACAO} caracteres.` };
    }
    if (p.alternativas.length > MAX_ALTERNATIVAS) {
      return { ok: false, mensagem: `Cada pergunta pode ter no máximo ${MAX_ALTERNATIVAS} alternativas.` };
    }
    for (const [j, a] of p.alternativas.entries()) {
      if (!unico(a.id)) return { ok: false, mensagem: `Pergunta ${n}: identificador de alternativa repetido.` };
      if (a.texto.length > MAX_ALTERNATIVA) {
        return {
          ok: false,
          mensagem: `Pergunta ${n}: a alternativa ${j + 1} pode ter no máximo ${MAX_ALTERNATIVA} caracteres.`,
        };
      }
      const erroImagemAlternativa = conferirImagem(n, `da alternativa ${j + 1}`, a.imagem);
      if (erroImagemAlternativa) return { ok: false, mensagem: erroImagemAlternativa };
    }
    if (p.correta_id !== null && !p.alternativas.some((a) => a.id === p.correta_id)) {
      return { ok: false, mensagem: `Pergunta ${n}: a alternativa correta não é uma das alternativas da pergunta.` };
    }
  }
  if (totalImagens > MAX_IMAGENS_QUIZ) {
    return {
      ok: false,
      mensagem: `Um quiz pode ter no máximo ${MAX_IMAGENS_QUIZ} imagens (uma por pergunta e uma por alternativa). Remova uma imagem para acrescentar outra.`,
    };
  }
  return { ok: true, valor: perguntas };
}

export type TentativaEntrada = { quizId: string; versao: string; tentativaId: string; respostas: RespostaQuiz[] };

/** Confere tudo o que a ação de enviar tentativa recebe. */
export function validarTentativa(entrada: {
  quizId: unknown;
  versao: unknown;
  tentativaId: unknown;
  respostas: unknown;
}): Resultado<TentativaEntrada> {
  const quizId = validarId(entrada.quizId);
  const versao = validarId(entrada.versao);
  const tentativaId = validarId(entrada.tentativaId);
  const respostas = validarRespostas(entrada.respostas);
  if (!quizId.ok) return quizId;
  if (!versao.ok) return versao;
  if (!tentativaId.ok) return tentativaId;
  if (!respostas.ok) return respostas;
  return { ok: true, valor: { quizId: quizId.valor, versao: versao.valor, tentativaId: tentativaId.valor, respostas: respostas.valor } };
}
