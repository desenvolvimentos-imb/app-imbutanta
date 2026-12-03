// Rota de ARQUIVO (não é tela): entrega a imagem de um informativo PÚBLICO ao visitante. Quem decide é o banco
// (a função devolve os bytes só se o informativo é público). Tudo que não seja imagem pública dá o MESMO 404, com
// corpo e cabeçalhos fixos, para a rota não revelar se o informativo existe (RF-013, RF-014).
// `?t=miniatura|leitura`; `?v=` só serve de chave de cache e é ignorado aqui.
import { CACHE_CONTROL_IMAGEM_PUBLICA, ErroConsultaPublica, lerImagemPublica } from "@/lib/informativos/publicas";
import { ehUuid } from "@/lib/informativos/url-publica";

// Sempre consulta o banco; a única cópia guardada é a do cache HTTP (CDN e navegador), com tempo limitado.
export const dynamic = "force-dynamic";

const NAO_ENCONTRADO = () =>
  new Response("Não encontrado", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = new URL(request.url).searchParams.get("t") ?? "leitura";
  if (!ehUuid(id) || (t !== "leitura" && t !== "miniatura")) return NAO_ENCONTRADO();

  let imagem: Buffer | null;
  try {
    imagem = await lerImagemPublica(id, t);
  } catch (erro) {
    if (erro instanceof ErroConsultaPublica) {
      return new Response("Indisponível", { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    throw erro;
  }
  if (!imagem) return NAO_ENCONTRADO();

  return new Response(new Uint8Array(imagem), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": CACHE_CONTROL_IMAGEM_PUBLICA,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
