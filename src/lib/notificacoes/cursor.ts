// Cursor da lista de notificações (research.md, D14): a página seguinte começa depois de `(criado_em, id)` do última notificação mostrado. Ao contrário de
// "pular N linhas", não repete nem perde notificação quando chegam notificações novas enquanto a pessoa lê. Puro: sem banco.

export const TAMANHO_DA_PAGINA = 20;

export type Cursor = { criado_em: string; id: string };

// Formatos fechados: o cursor volta do navegador e vai parar em um filtro, então só passa o que tem a cara exata de um instante e de um uuid.
const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function proximoCursor(ultimo: Cursor): string {
  return Buffer.from(JSON.stringify({ criado_em: ultimo.criado_em, id: ultimo.id })).toString("base64url");
}

export function decodificarCursor(texto: string | null | undefined): Cursor | null {
  if (!texto) return null;
  try {
    const valor = JSON.parse(Buffer.from(texto, "base64url").toString("utf8")) as Partial<Cursor> | null;
    if (!valor || typeof valor.criado_em !== "string" || typeof valor.id !== "string") return null;
    if (!INSTANTE.test(valor.criado_em) || !UUID.test(valor.id)) return null;
    return { criado_em: valor.criado_em, id: valor.id };
  } catch {
    return null;
  }
}

/** Filtro `or` do PostgREST: mais antigos que o cursor, ou do mesmo instante e de id menor (a ordem da lista é criado_em e id, do maior ao menor). */
export function condicaoDoCursor(c: Cursor): string {
  return `criado_em.lt.${c.criado_em},and(criado_em.eq.${c.criado_em},id.lt.${c.id})`;
}
