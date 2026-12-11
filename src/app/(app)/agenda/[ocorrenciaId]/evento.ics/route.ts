// Rota de ARQUIVO (não é tela): o `.ics` de UMA ocorrência, com a sessão de quem pede. Não existe assinatura de calendário. Evento inexistente e
// evento proibido dão o MESMO 404 (a visão devolve 0 linhas nos dois casos).
import { buscarOcorrencia, ErroConsultaAgenda } from "@/lib/agenda/consultas";
import { montarIcs } from "@/lib/agenda/ics";

const NAO_ENCONTRADO = () =>
  new Response("Não encontrado", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });

export async function GET(_pedido: Request, { params }: { params: Promise<{ ocorrenciaId: string }> }) {
  const { ocorrenciaId } = await params;
  try {
    const o = await buscarOcorrencia(ocorrenciaId);
    if (!o) return NAO_ENCONTRADO();
    return new Response(montarIcs(o), {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="evento.ics"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (erro) {
    if (erro instanceof ErroConsultaAgenda) return new Response("Indisponível", { status: 503, headers: { "Cache-Control": "no-store" } });
    throw erro;
  }
}
