// Rota de ARQUIVO (não é tela): entrega a imagem de um quiz (da pergunta ou de uma alternativa), com a sessão de quem pede. A
// regra de quem pode ver é a RLS do banco (a imagem segue a linha do quiz, que segue a do estudo). "Não existe", "não pode ler"
// (rascunho, outro ministério, estudo ou quiz fora do ar) e "id mal formado" dão o MESMO 404, com corpo e cabeçalhos idênticos,
// para a resposta não revelar nada (RF-022). Nada aqui sabe qual alternativa é a correta (RF-023).
// `?t=miniatura|leitura` (padrão `leitura`); a imagem nova tem outro id, então o cache pode ser imutável. Contrato:
// specs/016-quiz-com-imagens/contracts/rotas.md.
import { ErroConsultaQuiz, lerImagemQuiz } from "@/lib/quiz/consultas";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NAO_ENCONTRADO = () =>
  new Response("Não encontrado", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(request: Request, { params }: { params: Promise<{ id: string; imagemId: string }> }) {
  const { id, imagemId } = await params;
  const t = new URL(request.url).searchParams.get("t") ?? "leitura";
  if (!UUID.test(id) || !UUID.test(imagemId) || (t !== "leitura" && t !== "miniatura")) return NAO_ENCONTRADO();

  let imagem: Buffer | null;
  try {
    imagem = await lerImagemQuiz(id, imagemId, t);
  } catch (erro) {
    if (erro instanceof ErroConsultaQuiz) {
      return new Response("Indisponível", { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    throw erro;
  }
  if (!imagem) return NAO_ENCONTRADO();

  return new Response(new Uint8Array(imagem), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      // Privada (só o navegador de quem pediu guarda) e "para sempre": imagem nova = id novo.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
