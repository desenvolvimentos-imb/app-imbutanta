// "Baixar planilha" (feature 020, RF-025): um CSV só com os números agregados da tela. SEM o equilíbrio das escalas e SEM nomes de pessoas (este arquivo e `csv.ts`
// nem importam o equilíbrio; um teste confere). Mesmo pedido e mesmas funções da tela, então os números são os mesmos. O número do arquivo não é gravado, mas o DOWNLOAD fica no histórico de atividades (029), registrado antes de montar o arquivo.
import { NextResponse } from "next/server";
import { carregarRelatorioSemNomes, nomeDoEscopo } from "@/lib/relatorios/consultas";
import { montarCsv } from "@/lib/relatorios/csv";
import { ErroPeriodoRelatorio, ErroSemAcessoRelatorio } from "@/lib/relatorios/erros";
import { lerPedido } from "@/lib/relatorios/pedido";
import { ESCOPO_TODOS } from "@/lib/relatorios/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";

const SEM_CACHE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const naoExiste = () => new NextResponse(null, { status: 404, headers: SEM_CACHE });

/** Parte do nome do arquivo: só letras, números e hífen. */
const paraArquivo = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "relatorio";

export async function GET(request: Request) {
  const lido = lerPedido(new URL(request.url).searchParams);
  if (!lido.ok) return new NextResponse(lido.erro, { status: 400, headers: SEM_CACHE });
  const { pedido } = lido;

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return naoExiste();

  try {
    // Histórico (029): quem baixou, quando e de qual ministério/período. Se o registro falhar, o arquivo não é entregue; o banco também confere o acesso.
    const { error: erroRegistro } = await supabase.rpc("historico_registrar_download_relatorio", {
      p_ministerio: pedido.escopo === ESCOPO_TODOS ? null : pedido.escopo,
      p_de: pedido.de,
      p_ate: pedido.ate,
    });
    if (erroRegistro) {
      if (/sem_permissao/.test(erroRegistro.message)) return naoExiste();
      return new NextResponse("Não foi possível gerar a planilha agora.", { status: 500, headers: SEM_CACHE });
    }
    const dados = await carregarRelatorioSemNomes(pedido, await nomeDoEscopo(pedido.escopo));
    const nome = `relatorio-${paraArquivo(dados.escopoNome)}-${pedido.de}-${pedido.ate}.csv`;
    return new NextResponse(montarCsv(dados), {
      headers: { ...SEM_CACHE, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nome}"` },
    });
  } catch (e) {
    if (e instanceof ErroSemAcessoRelatorio) return naoExiste();
    if (e instanceof ErroPeriodoRelatorio) return new NextResponse("Período inválido.", { status: 400, headers: SEM_CACHE });
    return new NextResponse("Não foi possível gerar a planilha agora.", { status: 500, headers: SEM_CACHE });
  }
}
