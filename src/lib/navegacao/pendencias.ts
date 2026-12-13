// Contagens do que espera ação da pessoa, para os indicadores da navegação e o painel da tela inicial.
//
// Decisões (pesquisa R-05 e R-06 da funcionalidade 012):
//  - `cache` do React: o casco e a tela inicial pedem na mesma requisição e só uma consulta vai ao banco.
//  - Quem chama NÃO precisa esperar: o casco entrega a promessa e a navegação a lê dentro de <Suspense>, então as
//    contagens não atrasam o conteúdo da tela.
//  - Falha vira `null` (sem indicadores nem erro técnico), porque um indicador faltando é melhor que uma tela quebrada.
//  - Quem pode ver cada contagem é decidido pelo BANCO (RLS e funções): quem não decide recebe 0 em pedidos de entrada.
import { cache } from "react";
import { contarNaoLidos } from "@/lib/notificacoes/consultas";
import { contarConsultasPendentes } from "@/lib/disponibilidade/consultas";
import { contarPendencias } from "@/lib/escalas/consultas";
import { contarPedidosPendentes } from "@/lib/ministerios/consultas";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Papel, Pendencias } from "./definicao";

async function contarContasNovas(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { count } = await supabase
    .from("perfis")
    .select("id", { count: "exact", head: true })
    .eq("situacao", "pendente")
    .eq("email_verificado", true)
    .eq("cadastro_completo", true);
  return count ?? 0;
}

// Os argumentos são valores simples de propósito: o `cache` compara por valor, não por referência.
export const obterPendencias = cache(async (papel: Papel, lidera: boolean): Promise<Pendencias | null> => {
  try {
    const [escalas, consultasAguardando, pedidosEntrada, contasNovas, notificacoesNaoLidos] = await Promise.all([
      contarPendencias(),
      contarConsultasPendentes(),
      papel === "administrador" || lidera ? contarPedidosPendentes() : Promise.resolve(0),
      papel === "administrador" ? contarContasNovas() : Promise.resolve(0),
      contarNaoLidos(),
    ]);
    return {
      escalasSemResposta: escalas.sem_resposta,
      trocas: escalas.trocas_recebidas + escalas.trocas_para_aprovar,
      consultasAguardando,
      pedidosEntrada,
      contasNovas,
      notificacoesNaoLidos,
    };
  } catch (erro) {
    console.error("[navegacao] falha ao contar pendências", erro instanceof Error ? erro.message : erro);
    return null;
  }
});
