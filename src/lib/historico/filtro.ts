// Leitura e escrita dos filtros do histórico na barra de endereço (029). Só chaves conhecidas; o resto é ignorado. A barreira de verdade é do banco.
import { ACOES_DO_FILTRO, AREAS } from "./rotulos";
import type { Cursor, FiltroDoHistorico } from "./tipos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

type Parametros = Record<string, string | string[] | undefined> | URLSearchParams;
const pegar = (p: Parametros, chave: string): string | undefined => {
  const v = p instanceof URLSearchParams ? (p.get(chave) ?? undefined) : p[chave];
  const unico = Array.isArray(v) ? v[0] : v;
  return unico?.trim() ? unico.trim() : undefined;
};

export function lerFiltro(p: Parametros): FiltroDoHistorico {
  const f: FiltroDoHistorico = {};
  const autor = pegar(p, "autor");
  if (autor === "sistema" || (autor && UUID.test(autor))) f.autor = autor;
  const area = pegar(p, "area");
  if (area && area in AREAS) f.area = area;
  const acao = pegar(p, "acao");
  if (acao && acao in ACOES_DO_FILTRO) f.acao = acao;
  const ministerio = pegar(p, "ministerio");
  if (ministerio && UUID.test(ministerio)) f.ministerio = ministerio;
  const de = pegar(p, "de");
  if (de && DATA.test(de)) f.de = de;
  const ate = pegar(p, "ate");
  if (ate && DATA.test(ate)) f.ate = ate;
  const texto = pegar(p, "texto");
  if (texto) f.texto = texto.slice(0, 80);
  const tipo = pegar(p, "item_tipo");
  if (tipo && /^[a-z_]{1,40}$/.test(tipo)) f.item_tipo = tipo;
  const itemId = pegar(p, "item_id");
  if (itemId && itemId.length <= 80) f.item_id = itemId;
  return f;
}

export function lerCursor(p: Parametros): Cursor | null {
  const criado = pegar(p, "depois");
  const id = Number(pegar(p, "depois_id"));
  if (!criado || !Number.isInteger(id) || Number.isNaN(Date.parse(criado))) return null;
  return { criado, id };
}

export function paraBusca(f: FiltroDoHistorico, cursor?: Cursor | null): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
  if (cursor) {
    q.set("depois", cursor.criado);
    q.set("depois_id", String(cursor.id));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export const temFiltro = (f: FiltroDoHistorico) => Object.values(f).some(Boolean);

/** Quantos filtros o usuário escolheu (item_tipo e item_id contam como um só). */
export function contarFiltros(f: FiltroDoHistorico): number {
  const { item_tipo, item_id, ...resto } = f;
  return Object.values(resto).filter(Boolean).length + (item_tipo || item_id ? 1 : 0);
}

/** Atalho de período ("últimos N dias"): devolve `de` e `ate` em Brasília, no formato AAAA-MM-DD. */
export function periodoDosUltimosDias(dias: number, agora: Date = new Date()): { de: string; ate: string } {
  const f = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
  return { de: f.format(new Date(agora.getTime() - (dias - 1) * 86_400_000)), ate: f.format(agora) };
}
