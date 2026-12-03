// Endereços e parâmetros da página pública de informativos (feature 008). Funções puras: tudo que vem
// do endereço é validado AQUI, antes de qualquer consulta ao banco (o banco também é à prova de entrada
// ruim, mas a tela nunca depende disso).

/** Endereço fácil de divulgar da página pública. */
export const CAMINHO_PUBLICO = "/informativos-publicos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `true` só para um UUID bem formado (nada de `../`, `%00` ou texto solto). */
export function ehUuid(valor: unknown): valor is string {
  return typeof valor === "string" && UUID.test(valor);
}

const LIMITE_INICIAL = 10;
const LIMITE_MAXIMO = 100;

/**
 * Lê o `?limite=` do "Carregar mais": 10 por padrão, de 10 em 10, no máximo 100. Ausente, lixo, zero,
 * negativo ou decimal viram 10; valores quebrados sobem ao próximo múltiplo de 10.
 */
export function lerLimitePublico(valor: string | string[] | undefined): number {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  if (typeof texto !== "string" || !/^\d{1,9}$/.test(texto)) return LIMITE_INICIAL;
  const n = Number(texto);
  if (n < 1) return LIMITE_INICIAL;
  return Math.min(Math.ceil(n / 10) * 10, LIMITE_MAXIMO);
}

/** Endereço permanente de um informativo público (o próprio `id`). */
export function caminhoInformativoPublico(id: string): string {
  return `${CAMINHO_PUBLICO}/${id}`;
}

/**
 * Endereço da imagem pública. A versão (`imagem_versao`) só serve de chave de cache: quando a imagem
 * muda, o endereço muda; o servidor a ignora.
 */
export function caminhoImagemPublica(id: string, tamanho: "leitura" | "miniatura", versao?: string | null): string {
  const base = `${CAMINHO_PUBLICO}/${id}/imagem?t=${tamanho}`;
  return versao ? `${base}&v=${encodeURIComponent(versao)}` : base;
}

/** O endereço pertence à página pública (a lista, um informativo ou uma imagem)? */
export function ehRotaPublicaDeInformativos(pathname: string): boolean {
  return pathname === CAMINHO_PUBLICO || pathname.startsWith(`${CAMINHO_PUBLICO}/`);
}

/** Endereço base (`https://dominio`) da requisição atual, para montar links absolutos de prévia. */
export function baseDaRequisicao(cabecalhos: { get(nome: string): string | null }): string {
  const host = cabecalhos.get("x-forwarded-host") ?? cabecalhos.get("host");
  if (!host) return "http://localhost:3000";
  const local = host.startsWith("localhost") || host.startsWith("127.");
  const protocolo = cabecalhos.get("x-forwarded-proto") ?? (local ? "http" : "https");
  return `${protocolo}://${host}`;
}
