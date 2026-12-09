// Os números dos relatórios, em blocos (feature 020, decisão D4): `bloco=resumo` (os cartões, ou a visão geral) e `bloco=detalhes` (listas, estudos e o equilíbrio).
// SÓ `GET`, sempre sem cache. Aqui NÃO há regra de acesso: cada função do banco confere quem chama; sem permissão e ministério que não existe dão o MESMO 404.
// Esta rota NÃO registra escopo, pessoa nem período (RF-004): nenhum `console.log` e nenhuma gravação.
import { NextResponse } from "next/server";
import { buscarDisponibilidade, buscarEstudos, buscarPendencias, carregarResumo } from "@/lib/relatorios/consultas";
import { buscarEquilibrio } from "@/lib/relatorios/equilibrio";
import { ErroPeriodoRelatorio, ErroSemAcessoRelatorio } from "@/lib/relatorios/erros";
import { lerPedido } from "@/lib/relatorios/pedido";
import { ESCOPO_TODOS, type RespostaDetalhes } from "@/lib/relatorios/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";

const SEM_CACHE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const naoExiste = () => new NextResponse(null, { status: 404, headers: SEM_CACHE });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lido = lerPedido(params);
  if (!lido.ok) return NextResponse.json({ erro: lido.erro }, { status: 400, headers: SEM_CACHE });
  const { pedido } = lido;
  const bloco = params.get("bloco");

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return naoExiste();

  try {
    if (bloco === "resumo") return NextResponse.json(await carregarResumo(pedido), { headers: SEM_CACHE });
    if (bloco === "detalhes") {
      // A visão geral não tem detalhes: a tabela já veio no resumo.
      if (pedido.escopo === ESCOPO_TODOS) {
        const vazio: RespostaDetalhes = { pendencias: [], disponibilidade: [], estudos: { estudos: [], trilhas: [], quizzes: [] }, equilibrio: [] };
        return NextResponse.json(vazio, { headers: SEM_CACHE });
      }
      const [pendencias, disponibilidade, estudos, equilibrio] = await Promise.all([
        buscarPendencias(supabase, pedido),
        buscarDisponibilidade(supabase, pedido),
        buscarEstudos(supabase, pedido),
        buscarEquilibrio(pedido),
      ]);
      const corpo: RespostaDetalhes = { pendencias, disponibilidade, estudos, equilibrio };
      return NextResponse.json(corpo, { headers: SEM_CACHE });
    }
    return NextResponse.json({ erro: "Bloco desconhecido." }, { status: 400, headers: SEM_CACHE });
  } catch (e) {
    if (e instanceof ErroSemAcessoRelatorio) return naoExiste();
    if (e instanceof ErroPeriodoRelatorio) return NextResponse.json({ erro: "Período inválido." }, { status: 400, headers: SEM_CACHE });
    return NextResponse.json({ erro: "Não foi possível carregar o relatório agora." }, { status: 500, headers: SEM_CACHE });
  }
}
