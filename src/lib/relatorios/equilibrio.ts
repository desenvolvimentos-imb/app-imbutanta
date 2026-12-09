// O EQUILÍBRIO DAS ESCALAS (feature 020): a única informação por pessoa dos relatórios. Só a TELA importa este arquivo (via a rota de dados); a planilha e a
// impressão NÃO (o teste `relatorios-sem-nomes` confere os imports). Devolve nome e quantas vezes a pessoa foi escalada, em ordem alfabética (a ordem vem do banco).
// Nenhuma recusa, falta ou "disponibilidade" por pessoa.
import { criarClienteServidor } from "@/lib/supabase/server";
import { traduzirErro } from "./erros";
import type { LinhaEquilibrio, Pedido } from "./tipos";

export async function buscarEquilibrio(p: Pedido): Promise<LinhaEquilibrio[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("relatorio_equilibrio", { p_ministerio: p.escopo, p_de: p.de, p_ate: p.ate });
  if (error) throw traduzirErro("ler o equilíbrio das escalas", error.message);
  return (data ?? []) as LinhaEquilibrio[];
}
