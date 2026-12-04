// Textos da pontuação do quiz. É ferramenta de estudo, não prova: nenhuma frase tem tom de reprovação (RF e spec).

export type MensagemResultado = { titulo: string; complemento: string };

/** "Você acertou X de Y" mais uma frase curta e acolhedora. */
export function mensagemResultado(acertos: number, total: number): MensagemResultado {
  const titulo = `Você acertou ${acertos} de ${total}`;
  if (acertos === total) return { titulo, complemento: "Muito bem! Você acertou todas as perguntas." };
  if (acertos === 0) {
    return { titulo, complemento: "Sem problema: releia o estudo, reveja as respostas abaixo e refaça quando quiser." };
  }
  return { titulo, complemento: "Bom caminho! Reveja as respostas abaixo e refaça quando quiser." };
}

/** Acerto e erro SEMPRE por texto e símbolo, nunca só por cor. */
export function rotuloItem(acertou: boolean): { texto: string; simbolo: string } {
  return acertou ? { texto: "Acertou", simbolo: "✓" } : { texto: "Errou", simbolo: "✗" };
}

/** "Falta responder a pergunta 4." / "Faltam responder as perguntas 2 e 7." / "… 1, 3 e 5." */
export function textoFaltam(numeros: number[]): string {
  if (numeros.length === 0) return "";
  if (numeros.length === 1) return `Falta responder a pergunta ${numeros[0]}.`;
  const inicio = numeros.slice(0, -1).join(", ");
  return `Faltam responder as perguntas ${inicio} e ${numeros[numeros.length - 1]}.`;
}

// ===== Pontuações próprias (última e melhor) =====
export type Pontuacao = { acertos: number; total: number; em: string };

/** "6 de 10 · 4 de dezembro de 2026" (dia no fuso de São Paulo, não o do servidor). */
export function descreverPontuacao(p: Pontuacao): string {
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(p.em));
  return `${p.acertos} de ${p.total} · ${dia}`;
}

/**
 * A última (mais recente) e a melhor (maior proporção acertos/total; empate: a mais recente) de uma lista de tentativas, ou `null` sem
 * nenhuma. Mesma regra da visão `minhas_pontuacoes_quiz`; a tela usa a visão, esta função garante a regra por teste.
 */
export function melhorEUltima(tentativas: Pontuacao[]): { ultima: Pontuacao; melhor: Pontuacao } | null {
  if (tentativas.length === 0) return null;
  const maisRecenteDepois = (a: Pontuacao, b: Pontuacao) => new Date(b.em).getTime() - new Date(a.em).getTime();
  const ordenadas = tentativas.slice().sort(maisRecenteDepois);
  const melhor = ordenadas.reduce((m, p) => (p.acertos / p.total > m.acertos / m.total ? p : m));
  return { ultima: ordenadas[0], melhor };
}

// ===== Resumo para quem gerencia =====
export type ResumoQuiz = { suficiente: false } | { suficiente: true; pessoas: number; media_percentual: number };

/** "N pessoas responderam; média de P% de acertos" ou "Poucas respostas ainda". Com `suficiente` falso NUNCA devolve número (RF-032). */
export function textoResumo(r: ResumoQuiz): string {
  if (!r.suficiente) return "Poucas respostas ainda";
  return `${r.pessoas} pessoas responderam; média de ${r.media_percentual}% de acertos`;
}
