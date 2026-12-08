// Rota que envia os avisos ao aparelho (feature 015, contracts/envio-aparelho.md). Quem chama é SÓ o agendador do banco (`pg_net`), com `Authorization: Bearer <SEGREDO_ENVIO_AVISOS>`.
// O `proxy.ts` deixa esta rota passar sem exigir login (não há pessoa logada aqui): quem protege é o segredo. Sem ele, ou com valor errado: 401, sem corpo e sem tocar no banco.
// Qualquer método que não seja POST recebe 405 do próprio Next (só `POST` é exportado).
import { createHash, timingSafeEqual } from "node:crypto";
import { enviadorDoAmbiente } from "@/lib/avisos/enviador";
import { executarEnvio } from "@/lib/avisos/rodada-de-envio";
import { criarClienteDeServico } from "@/lib/supabase/servico";

/** Comparação em tempo constante (compara os resumos, que têm sempre o mesmo tamanho). */
function iguais(a: string, b: string): boolean {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

export async function POST(request: Request) {
  const segredo = process.env.SEGREDO_ENVIO_AVISOS;
  if (!segredo || !iguais(request.headers.get("authorization") ?? "", `Bearer ${segredo}`)) {
    return new Response(null, { status: 401 });
  }
  const enviador = enviadorDoAmbiente();
  if (!enviador) {
    console.error("[avisos] envio sem chaves configuradas");
    return Response.json({ erro: "envio_nao_configurado" }, { status: 503 });
  }
  try {
    return Response.json(await executarEnvio(criarClienteDeServico(), enviador));
  } catch {
    // Sem detalhes no registro: nenhum endereço, chave ou texto de aviso.
    console.error("[avisos] falha inesperada no envio");
    return Response.json({ erro: "falha_no_envio" }, { status: 500 });
  }
}
