// Servidor HTTP de Node (sem dependências) que se comporta como o YouTube só no que o app usa: o endereço de verificação
// (`/oembed`) e as imagens de pré-visualização (`/vi/<id>/<nome>.jpg`). O servidor do Next consulta ESTE servidor (por
// YOUTUBE_OEMBED_URL e YOUTUBE_IMAGENS_URL), fora do alcance do `page.route` do navegador. Os testes mudam a resposta de um
// vídeo por `/__estado?id=&modo=` (ex.: removido depois de publicado) e voltam ao normal por `/__reset`.
// Subida: `npx tsx tests/e2e/apoio/youtube-falso.ts` (o Playwright faz isso como segundo `webServer`).
import { createServer } from "node:http";
import { jpegMinimo } from "../ajuda/informativos";
import { PORTA_YOUTUBE_FALSO, VIDEO, type ModoDoVideo } from "../ajuda/youtube";

const MODOS: ModoDoVideo[] = ["ok", "removido", "nao-incorporavel", "erro", "sem-maxres"];
const PADRAO: Record<string, ModoDoVideo> = {
  [VIDEO.NAO_ENCONTRADO]: "removido",
  [VIDEO.NAO_INCORPORAVEL]: "nao-incorporavel",
  [VIDEO.SEM_RESPOSTA]: "erro",
  [VIDEO.SEM_MAXRES]: "sem-maxres",
};
const alterados = new Map<string, ModoDoVideo>();
let requisicoes: { metodo: string; caminho: string }[] = [];

const modoDe = (id: string): ModoDoVideo => alterados.get(id) ?? PADRAO[id] ?? "ok";
const jpeg = jpegMinimo();

const servidor = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const caminho = url.pathname;
  const responder = (status: number, tipo: string, corpo: string | Buffer) => {
    res.writeHead(status, { "content-type": tipo, "content-length": Buffer.byteLength(corpo) });
    res.end(corpo);
  };

  if (!caminho.startsWith("/__")) requisicoes.push({ metodo: req.method ?? "GET", caminho: caminho + url.search });

  if (caminho === "/__estado") {
    const id = url.searchParams.get("id") ?? "";
    const modo = url.searchParams.get("modo") as ModoDoVideo;
    if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !MODOS.includes(modo)) return responder(400, "text/plain", "pedido inválido");
    alterados.set(id, modo);
    return responder(200, "text/plain", "ok");
  }
  if (caminho === "/__reset") {
    alterados.clear();
    requisicoes = [];
    return responder(200, "text/plain", "ok");
  }
  if (caminho === "/__requisicoes") return responder(200, "application/json", JSON.stringify(requisicoes));

  if (caminho === "/oembed") {
    const alvo = new URL(url.searchParams.get("url") ?? "http://x/");
    const id = alvo.searchParams.get("v") ?? "";
    const modo = modoDe(id);
    if (modo === "removido") return responder(404, "text/plain", "Not Found");
    if (modo === "nao-incorporavel") return responder(401, "text/plain", "Unauthorized");
    if (modo === "erro") return responder(500, "text/plain", "Internal Server Error");
    const corpo = { type: "video", version: "1.0", title: `Vídeo fictício ${id}`, author_name: "Canal fictício", provider_name: "YouTube" };
    return responder(200, "application/json; charset=utf-8", JSON.stringify(corpo));
  }

  const imagem = /^\/vi\/([A-Za-z0-9_-]{11})\/(maxresdefault|mqdefault)\.jpg$/.exec(caminho);
  if (imagem) {
    const [, id, nome] = imagem;
    const modo = modoDe(id);
    if (modo === "removido") return responder(404, "text/plain", "Not Found");
    if (nome === "maxresdefault" && modo === "sem-maxres") return responder(404, "text/plain", "Not Found");
    return responder(200, "image/jpeg", jpeg);
  }

  return responder(404, "text/plain", "Not Found");
});

servidor.listen(PORTA_YOUTUBE_FALSO, "127.0.0.1", () => {
  console.log(`[youtube-falso] ouvindo em http://127.0.0.1:${PORTA_YOUTUBE_FALSO}`);
});
