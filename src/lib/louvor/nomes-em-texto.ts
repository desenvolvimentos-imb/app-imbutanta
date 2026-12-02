// Conferência de NOMES DE PESSOAS em texto livre (006, research.md decisão 8).
//
// As regras e o arquivo de regras não podem trazer dados de pessoas (repositório público, privacidade e
// IA externa). Os parâmetros só aceitam números, opções fixas e nomes de funções; o único texto livre é a
// observação da regra. Esta conferência procura nela uma palavra inteira, com 4 ou mais letras, que seja
// parte do nome de algum participante do ministério (sem acento nem caixa).
//
// É uma redução de risco, não uma garantia: apelidos e pessoas fora do cadastro não são detectados.
// Palavras que são nome de função ou do vocabulário das próprias regras são ignoradas, para não acusar
// "Áudio" ou "pessoa" por engano.
import { CATALOGO } from "./tipos-regra";

const TAMANHO_MINIMO = 4;

/** Sem acento, em minúsculas. */
export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Palavras (só letras) de um texto, sem acento nem caixa. */
function palavras(texto: string): string[] {
  return semAcento(texto).split(/[^a-z]+/).filter((p) => p.length > 0);
}

/** Palavras que aparecem nos textos do próprio catálogo ("pessoa", "participações", "limite"...). */
const VOCABULARIO_DAS_REGRAS: ReadonlySet<string> = new Set(
  CATALOGO.flatMap((d) => [d.titulo, d.explicacao, ...d.campos.flatMap((c) => [c.rotulo, c.ajuda])].flatMap(palavras)),
);

/**
 * A palavra de `texto` que coincide com uma palavra de nome de participante, ou `null` se não houver.
 * `vocabularioPermitido` são textos extras a ignorar (por exemplo, os nomes das funções do ministério).
 */
export function citaNomeDePessoa(texto: string, nomesDePessoas: string[], vocabularioPermitido: string[] = []): string | null {
  const permitidas = new Set([...VOCABULARIO_DAS_REGRAS, ...vocabularioPermitido.flatMap(palavras)]);
  const proibidas = new Set(
    nomesDePessoas.flatMap(palavras).filter((p) => p.length >= TAMANHO_MINIMO && !permitidas.has(p)),
  );
  for (const p of palavras(texto)) {
    if (proibidas.has(p)) return p;
  }
  return null;
}
