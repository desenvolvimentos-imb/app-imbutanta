// "Baixar planilha" do histórico (029, RF-016): só administrador. O banco confere de novo e GRAVA o download no histórico na mesma chamada.
import { NextResponse } from "next/server";
import { montarCsvDoHistorico } from "@/lib/historico/csv";
import { ErroLimiteDaPlanilha, ErroSemAcessoHistorico, exportarHistorico } from "@/lib/historico/consultas";
import { lerFiltro } from "@/lib/historico/filtro";
import { criarClienteServidor } from "@/lib/supabase/server";

const SEM_CACHE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const naoExiste = () => new NextResponse(null, { status: 404, headers: SEM_CACHE });

export async function GET(request: Request) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return naoExiste();
  const filtro = lerFiltro(new URL(request.url).searchParams);
  try {
    const linhas = await exportarHistorico(filtro);
    const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
    return new NextResponse(montarCsvDoHistorico(linhas), {
      headers: { ...SEM_CACHE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="historico-${hoje}.csv"` },
    });
  } catch (e) {
    if (e instanceof ErroSemAcessoHistorico) return naoExiste();
    if (e instanceof ErroLimiteDaPlanilha) return new NextResponse("Há registros demais para uma planilha. Use filtros para reduzir o resultado.", { status: 400, headers: SEM_CACHE });
    return new NextResponse("Não foi possível gerar a planilha agora.", { status: 500, headers: SEM_CACHE });
  }
}
