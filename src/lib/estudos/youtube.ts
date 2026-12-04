// Tudo que o app sabe do YouTube. REGRA DE PRIVACIDADE (decisões 6 e 7 do research): o aparelho de quem LÊ nunca fala com o
// YouTube antes do toque em "Assistir". Quem fala com o YouTube é o SERVIDOR do app: ao adicionar o vídeo (confere que
// existe e pode ser incorporado, e baixa a imagem de pré-visualização, que o app guarda) e ao assistir (confere de novo).
// Nenhum script do Google é carregado.
//
// Segurança das consultas do servidor (SSRF): o endereço-base é FIXO no código (as variáveis YOUTUBE_OEMBED_URL e
// YOUTUBE_IMAGENS_URL existem só para os testes apontarem para um servidor falso); a ÚNICA entrada vinda da pessoa é o
// identificador de 11 caracteres [A-Za-z0-9_-], validado antes; não segue redirecionamento; tempo limite de 5 s; tamanho
// máximo da resposta. Este arquivo não lê o ambiente na carga (só dentro das funções), então os endereços puros
// (`extrairIdYoutube`, `urlDoVideo`, `urlDeIncorporacao`) também servem à tela.
import { MAX_TITULO_VIDEO } from "@/lib/estudos/validacao";

const ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;
const HOSTS_YOUTUBE = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);
const CAMINHOS_COM_ID = new Set(["shorts", "embed", "live"]);

/**
 * O identificador do vídeo a partir de um link do YouTube, ou `null`. Só `https`, só os domínios e formatos da lista de
 * [contracts/rotas.md]; o resto do endereço (tempo de início, lista, `?si=`) é ignorado. Qualquer outra coisa é recusada.
 */
export function extrairIdYoutube(entrada: unknown): string | null {
  if (typeof entrada !== "string") return null;
  const texto = entrada.trim();
  if (texto === "" || texto.length > 300 || /\s/.test(texto)) return null;
  let url: URL;
  try {
    url = new URL(texto);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.port !== "") return null;
  const host = url.hostname.toLowerCase();
  const partes = url.pathname.split("/").slice(1);
  if (partes.at(-1) === "") partes.pop(); // barra final

  let candidato: string | null = null;
  if (HOSTS_YOUTUBE.has(host)) {
    if (partes.length === 1 && partes[0] === "watch") candidato = url.searchParams.get("v");
    else if (partes.length === 2 && CAMINHOS_COM_ID.has(partes[0])) candidato = partes[1];
  } else if (host === "youtu.be") {
    if (partes.length === 1) candidato = partes[0];
  } else if (host === "www.youtube-nocookie.com") {
    if (partes.length === 2 && partes[0] === "embed") candidato = partes[1];
  }
  return candidato !== null && ID_YOUTUBE.test(candidato) ? candidato : null;
}

/** Endereço do vídeo no YouTube (o link "Tentar abrir no YouTube"). */
export const urlDoVideo = (id: string) => `https://www.youtube.com/watch?v=${id}`;

/** Endereço do player em modo de privacidade reforçada (sem cookies de rastreamento até a pessoa interagir). */
export const urlDeIncorporacao = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;

// Consultas do servidor ------------------------------------------------------------------------------------------

const TEMPO_LIMITE_PADRAO_MS = 5000;
const LIMITE_OEMBED = 64 * 1024;
const LIMITE_PREVIA = 150 * 1024;

type Opcoes = { fetch?: typeof fetch; tempoLimiteMs?: number };

const baseOembed = () => process.env.YOUTUBE_OEMBED_URL || "https://www.youtube.com/oembed";
const baseImagens = () => (process.env.YOUTUBE_IMAGENS_URL || "https://i.ytimg.com").replace(/\/+$/, "");

/** Lê o corpo até `limite` bytes; passou disso, devolve `null` (e para de baixar). */
async function lerLimitado(resposta: Response, limite: number): Promise<Buffer | null> {
  const declarado = Number(resposta.headers.get("content-length"));
  if (Number.isFinite(declarado) && declarado > limite) {
    await resposta.body?.cancel().catch(() => undefined);
    return null;
  }
  if (!resposta.body) return Buffer.alloc(0);
  const leitor = resposta.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.length;
    if (total > limite) {
      await leitor.cancel().catch(() => undefined);
      return null;
    }
    partes.push(value);
  }
  return Buffer.concat(partes);
}

export type ResultadoOembed = { situacao: "disponivel"; titulo: string } | { situacao: "indisponivel" } | { situacao: "inconclusivo" };

/**
 * Pergunta ao YouTube (oEmbed) se o vídeo existe, é público e pode ser exibido em outros sites. `200` → `disponivel` com o
 * título; `404`, `401` e `403` → `indisponivel` (resposta DEFINITIVA); qualquer outra coisa (erro do YouTube, rede, tempo
 * esgotado, resposta enorme ou estranha) → `inconclusivo`: o app não afirma nada.
 */
export async function consultarOembed(id: string, opcoes: Opcoes = {}): Promise<ResultadoOembed> {
  if (!ID_YOUTUBE.test(id)) return { situacao: "inconclusivo" };
  const buscar = opcoes.fetch ?? fetch;
  const endereco = new URL(baseOembed());
  endereco.searchParams.set("url", urlDoVideo(id));
  endereco.searchParams.set("format", "json");
  try {
    const resposta = await buscar(endereco, {
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(opcoes.tempoLimiteMs ?? TEMPO_LIMITE_PADRAO_MS),
      headers: { accept: "application/json" },
    });
    if (resposta.status === 404 || resposta.status === 401 || resposta.status === 403) {
      await resposta.body?.cancel().catch(() => undefined);
      return { situacao: "indisponivel" };
    }
    if (resposta.status !== 200) {
      await resposta.body?.cancel().catch(() => undefined);
      return { situacao: "inconclusivo" };
    }
    const corpo = await lerLimitado(resposta, LIMITE_OEMBED);
    if (!corpo) return { situacao: "inconclusivo" };
    const dados = JSON.parse(corpo.toString("utf8")) as { title?: unknown };
    const titulo = typeof dados.title === "string" ? dados.title.trim().slice(0, MAX_TITULO_VIDEO).trim() : "";
    return titulo ? { situacao: "disponivel", titulo } : { situacao: "inconclusivo" };
  } catch {
    return { situacao: "inconclusivo" };
  }
}

/** Largura e altura de um JPEG, lidas do marcador de quadro (SOFn); `null` se não achar. */
export function dimensoesJpeg(bytes: Buffer): { largura: number; altura: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marcador = bytes[i + 1];
    if (marcador === 0xff) {
      i += 1;
      continue;
    }
    // SOF0..SOF15, menos DHT (C4), JPG (C8) e DAC (CC)
    if (marcador >= 0xc0 && marcador <= 0xcf && marcador !== 0xc4 && marcador !== 0xc8 && marcador !== 0xcc) {
      const altura = bytes.readUInt16BE(i + 5);
      const largura = bytes.readUInt16BE(i + 7);
      return largura > 0 && altura > 0 ? { largura, altura } : null;
    }
    if (marcador === 0xd8 || marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) {
      i += 2;
      continue;
    }
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  return null;
}

export type PreviaBaixada = { bytes: Buffer; largura: number; altura: number };

/**
 * A imagem de pré-visualização: `maxresdefault.jpg` (1280×720) se existir e pesar até 150 KB; senão `mqdefault.jpg`
 * (320×180). Confere a assinatura JPEG, o tamanho e as dimensões; `null` quando nenhuma serve (o bloco fica sem imagem).
 */
export async function baixarPrevia(id: string, opcoes: Opcoes = {}): Promise<PreviaBaixada | null> {
  if (!ID_YOUTUBE.test(id)) return null;
  const buscar = opcoes.fetch ?? fetch;
  for (const nome of ["maxresdefault", "mqdefault"]) {
    try {
      const resposta = await buscar(`${baseImagens()}/vi/${id}/${nome}.jpg`, {
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(opcoes.tempoLimiteMs ?? TEMPO_LIMITE_PADRAO_MS),
      });
      if (resposta.status !== 200) {
        await resposta.body?.cancel().catch(() => undefined);
        continue;
      }
      const bytes = await lerLimitado(resposta, LIMITE_PREVIA);
      if (!bytes || bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) continue;
      const dimensoes = dimensoesJpeg(bytes);
      if (!dimensoes || dimensoes.largura > 4000 || dimensoes.altura > 4000) continue;
      return { bytes, ...dimensoes };
    } catch {
      continue;
    }
  }
  return null;
}
