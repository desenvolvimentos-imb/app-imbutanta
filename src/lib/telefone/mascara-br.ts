// Máscara do celular brasileiro, (11) 95673-2628. Código de cliente: puro e leve, sem a biblioteca de telefones (ADR 0022).
// A máscara só REFORMATA o que a pessoa digita ou cola; nunca recusa uma tecla (quem usa teclado precisa de Backspace, setas, etc.).

export const soDigitos = (texto: string): string => texto.replace(/\D/g, "");

/** Formata aos poucos: "11" → "(11", "119" → "(11) 9", "11956732628" → "(11) 95673-2628". Limita a 11 dígitos. */
export function aplicarMascaraBr(texto: string): string {
  const d = soDigitos(texto).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Posição do cursor no texto formatado, depois de `digitosAntes` dígitos (para o cursor não pular ao reformatar). */
export function posicaoDoCursor(formatado: string, digitosAntes: number): number {
  if (digitosAntes <= 0) return 0;
  let vistos = 0;
  for (let i = 0; i < formatado.length; i++) {
    if (/\d/.test(formatado[i])) vistos++;
    if (vistos === digitosAntes) return i + 1;
  }
  return formatado.length;
}
