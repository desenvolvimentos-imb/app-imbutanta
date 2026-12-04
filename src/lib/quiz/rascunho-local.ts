// Rascunho das respostas do quiz, guardado no aparelho (D9): uma queda de conexão ou o fechamento acidental da tela não faz
// a pessoa perder o que já marcou. Guarda SÓ ids e o índice da pergunta (nunca o texto das alternativas) e nunca vai ao
// servidor. Tudo dentro de try/catch: modo privado, armazenamento bloqueado ou cheio apenas desliga o recurso (o quiz segue
// funcionando, sem o conforto da recuperação).
import type { RespostaQuiz } from "@/lib/quiz/validacao";

const PREFIXO = "imbutanta:quiz:";

export type RascunhoQuiz = {
  /** Versão do quiz que estava na tela. Se o servidor tem outra, o rascunho é de um quiz que mudou e é descartado. */
  versao: string;
  /** Identificador da tentativa, gerado na primeira resposta e mantido até o sucesso: reenviar conta uma vez só (D6). */
  tentativaId: string;
  respostas: RespostaQuiz[];
  indice: number;
};

/** Chave por pessoa E quiz: duas pessoas no mesmo aparelho não enxergam o rascunho uma da outra. */
export function chaveQuiz(pessoaId: string, quizId: string): string {
  return `${PREFIXO}${pessoaId}:${quizId}`;
}

function armazem(): Storage | null {
  try {
    const s = globalThis.localStorage;
    return s ?? null;
  } catch {
    return null;
  }
}

/** O recurso funciona neste aparelho? (A tela avisa, em texto curto, quando não.) */
export function disponivel(): boolean {
  const s = armazem();
  if (!s) return false;
  try {
    const teste = `${PREFIXO}__teste`;
    s.setItem(teste, "1");
    s.removeItem(teste);
    return true;
  } catch {
    return false;
  }
}

/** Lê o rascunho. Versão diferente da do servidor = o quiz mudou: apaga e devolve nulo. Lixo na chave vale como ausente. */
export function lerRascunho(pessoaId: string, quizId: string, versaoAtual: string): RascunhoQuiz | null {
  const s = armazem();
  if (!s) return null;
  try {
    const bruto = s.getItem(chaveQuiz(pessoaId, quizId));
    if (bruto === null) return null;
    const v = JSON.parse(bruto) as Partial<RascunhoQuiz> | null;
    if (
      !v ||
      typeof v.versao !== "string" ||
      typeof v.tentativaId !== "string" ||
      !Array.isArray(v.respostas) ||
      typeof v.indice !== "number"
    ) {
      return null;
    }
    if (v.versao !== versaoAtual) {
      s.removeItem(chaveQuiz(pessoaId, quizId));
      return null;
    }
    return { versao: v.versao, tentativaId: v.tentativaId, respostas: v.respostas, indice: v.indice };
  } catch {
    return null;
  }
}

/** Grava a cada toque. Copia só os campos conhecidos e só os ids das respostas (nada de texto). */
export function gravarRascunho(pessoaId: string, quizId: string, r: RascunhoQuiz): void {
  const s = armazem();
  if (!s) return;
  try {
    const limpo: RascunhoQuiz = {
      versao: r.versao,
      tentativaId: r.tentativaId,
      respostas: r.respostas.map((x) => ({ pergunta_id: x.pergunta_id, alternativa_id: x.alternativa_id })),
      indice: r.indice,
    };
    s.setItem(chaveQuiz(pessoaId, quizId), JSON.stringify(limpo));
  } catch {
    /* sem armazenamento: segue sem recuperação */
  }
}

/** Depois do envio com sucesso, de "começar de novo" ou de quiz que mudou: aquele quiz não tem mais o que recuperar. */
export function limpar(pessoaId: string, quizId: string): void {
  try {
    armazem()?.removeItem(chaveQuiz(pessoaId, quizId));
  } catch {
    /* nada a fazer */
  }
}

/** Ao sair da conta: o aparelho pode ser de outra pessoa depois. Apaga todas as chaves do quiz e nenhuma outra. */
export function limparTudo(): void {
  const s = armazem();
  if (!s) return;
  try {
    const apagar: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k && k.startsWith(PREFIXO)) apagar.push(k);
    }
    apagar.forEach((k) => s.removeItem(k));
  } catch {
    /* nada a fazer */
  }
}
