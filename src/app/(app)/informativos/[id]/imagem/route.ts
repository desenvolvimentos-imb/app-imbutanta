// Rota de ARQUIVO (não é tela): entrega a imagem de um informativo, com a sessão de quem pede. A
// regra de quem pode ver é a RLS (a imagem segue a linha do informativo). "Não existe" e "não pode
// ler" dão o MESMO 404, para a imagem não revelar nada (RF-039). `?t=miniatura|leitura`; `?v=` só serve
// de chave de cache (a imagem nova muda a versão e, com ela, o endereço).
import { lerImagemInformativo, ErroConsultaInformativo } from "@/lib/informativos/consultas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NAO_ENCONTRADO = () =>
  new Response("Não encontrado", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = new URL(request.url).searchParams.get("t") ?? "leitura";
  if (!UUID.test(id) || (t !== "leitura" && t !== "miniatura")) return NAO_ENCONTRADO();

  let imagem: Buffer | null;
  try {
    imagem = await lerImagemInformativo(id, t);
  } catch (erro) {
    if (erro instanceof ErroConsultaInformativo) return new Response("Indisponível", { status: 503, headers: { "Cache-Control": "no-store" } });
    throw erro;
  }
  if (!imagem) return NAO_ENCONTRADO();

  return new Response(new Uint8Array(imagem), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      // Privada (só o navegador de quem pediu guarda) e "para sempre": a imagem nova muda o `?v=`.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
