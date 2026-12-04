// Identificadores INVENTADOS (11 caracteres) que o servidor falso de YouTube (`tests/e2e/apoio/youtube-falso.ts`) sabe
// responder de cada jeito, e o ponto de controle para mudar a resposta de um vídeo durante o teste.
export const PORTA_YOUTUBE_FALSO = 4010;
export const URL_YOUTUBE_FALSO = `http://127.0.0.1:${PORTA_YOUTUBE_FALSO}`;

export const VIDEO = {
  /** Vídeos normais, com título e as duas imagens. */
  OK1: "vidOk000001",
  OK2: "vidOk000002",
  OK3: "vidOk000003",
  /** oEmbed devolve 404 (não existe ou foi removido). */
  NAO_ENCONTRADO: "vid40400001",
  /** oEmbed devolve 401 (não permite ser exibido em outros sites). */
  NAO_INCORPORAVEL: "vid40100001",
  /** oEmbed devolve 500 (o YouTube não respondeu direito). */
  SEM_RESPOSTA: "vid50000001",
  /** Tem título, mas não tem `maxresdefault` (só `mqdefault`). */
  SEM_MAXRES: "vidSemMax01",
} as const;

for (const [nome, id] of Object.entries(VIDEO)) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error(`id de vídeo falso inválido: ${nome}`);
}

export const linkDoVideo = (id: string, formato: "completo" | "curto" | "shorts" | "embed" = "completo") =>
  formato === "curto"
    ? `https://youtu.be/${id}?si=teste`
    : formato === "shorts"
      ? `https://youtube.com/shorts/${id}`
      : formato === "embed"
        ? `https://www.youtube.com/embed/${id}`
        : `https://www.youtube.com/watch?v=${id}&t=30s`;

export type ModoDoVideo = "ok" | "removido" | "nao-incorporavel" | "erro" | "sem-maxres";

/** Muda, durante o teste, como o servidor falso responde por um vídeo (ex.: removido depois de publicado). */
export async function mudarVideoFalso(id: string, modo: ModoDoVideo): Promise<void> {
  const r = await fetch(`${URL_YOUTUBE_FALSO}/__estado?id=${encodeURIComponent(id)}&modo=${modo}`);
  if (!r.ok) throw new Error(`servidor falso de YouTube recusou a mudança: ${r.status}`);
}

export async function restaurarVideosFalsos(): Promise<void> {
  const r = await fetch(`${URL_YOUTUBE_FALSO}/__reset`);
  if (!r.ok) throw new Error(`servidor falso de YouTube recusou o reinício: ${r.status}`);
}

/** O que o servidor falso recebeu (para provar que quem consulta o YouTube é o servidor do app). */
export async function requisicoesAoYoutubeFalso(): Promise<{ metodo: string; caminho: string }[]> {
  const r = await fetch(`${URL_YOUTUBE_FALSO}/__requisicoes`);
  return (await r.json()) as { metodo: string; caminho: string }[];
}
