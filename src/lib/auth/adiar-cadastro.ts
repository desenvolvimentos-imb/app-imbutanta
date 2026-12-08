// "Agora não" na tela "Complete seu cadastro" (RF-018/RF-019, contracts/rotas.md): um cookie de SESSÃO (sem data de validade, some ao fechar o
// navegador) guarda a hora do adiamento; vale por no máximo 12 horas. Ao entrar de novo, o cookie é apagado e a tela volta.
// Funções puras aqui; quem lê e grava o cookie são as ações e páginas do servidor.
export const COOKIE_ADIAR_CADASTRO = "adiar_cadastro";
export const TETO_ADIAMENTO_MS = 12 * 60 * 60 * 1000;

export const OPCOES_COOKIE_ADIAR = { httpOnly: true, sameSite: "lax", path: "/" } as const;

/** O valor do cookie é a hora (em milissegundos) em que a pessoa tocou "Agora não". */
export function valorDoAdiamento(agora = Date.now()): string {
  return String(agora);
}

/** Vale se o cookie existe, é uma hora válida, não é do futuro e tem menos de 12 horas. */
export function cadastroAdiado(valor: string | undefined | null, agora = Date.now()): boolean {
  if (!valor || !/^\d{10,16}$/.test(valor)) return false;
  const quando = Number(valor);
  return quando <= agora && agora - quando < TETO_ADIAMENTO_MS;
}
