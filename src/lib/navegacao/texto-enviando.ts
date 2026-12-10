// O texto de um botão enquanto envia (funcionalidade 023, RF-020): diz o que acontece ("Salvando...", "Publicando...") em vez de um
// "Aguarde..." genérico. Deriva do verbo do texto original ("Salvar alterações" → "Salvando..."); se o texto não começa por um verbo
// conhecido, cai em "Enviando...". Lista fechada de propósito: um palpite sobre qualquer palavra poderia inventar um verbo.
const VERBOS = [
  "Adicionar", "Alterar", "Aprovar", "Aceitar", "Arquivar", "Atualizar", "Cadastrar", "Cancelar", "Concluir", "Confirmar", "Continuar",
  "Criar", "Desativar", "Desmarcar", "Entrar", "Excluir", "Fechar", "Gerar", "Importar", "Marcar", "Publicar", "Reabrir", "Reativar",
  "Recusar", "Remover", "Restaurar", "Sair", "Salvar", "Validar", "Ativar", "Baixar", "Limpar", "Responder",
] as const;

const GERUNDIO: Record<string, string> = { Sair: "Saindo" };

export const TEXTO_ENVIANDO_PADRAO = "Enviando...";

/** Aceita o texto do botão como o React o recebe (texto simples ou pedaços); usa o primeiro pedaço de texto. */
export function textoEnviandoDe(filhos: unknown): string {
  const texto = Array.isArray(filhos) ? filhos.find((f): f is string => typeof f === "string") : filhos;
  if (typeof texto !== "string") return TEXTO_ENVIANDO_PADRAO;
  const verbo = texto.trim().split(/\s+/)[0]?.replace(/[….]+$/, "") ?? "";
  if (!(VERBOS as readonly string[]).includes(verbo)) return TEXTO_ENVIANDO_PADRAO;
  if (GERUNDIO[verbo]) return `${GERUNDIO[verbo]}...`;
  const fim = verbo.slice(-2); // ar → ando, er → endo, ir → indo
  return `${verbo.slice(0, -2)}${fim === "ar" ? "ando" : fim === "er" ? "endo" : "indo"}...`;
}
