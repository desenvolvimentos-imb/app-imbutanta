// Lê o pedido de um relatório (escopo, período) dos parâmetros do endereço, para as rotas de dados, de planilha e de impressão (feature 020).
// Aqui NÃO há regra de acesso: o banco decide quem pode ver o quê. Só se confere o formato e o período.
import { ESCOPO_TODOS, type Pedido } from "./tipos";
import { calcularPeriodo, hojeEmSaoPaulo } from "./periodo";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ResultadoPedido = { ok: true; pedido: Pedido } | { ok: false; erro: string };

export function lerPedido(params: URLSearchParams, hoje: string = hojeEmSaoPaulo()): ResultadoPedido {
  const escopo = params.get("escopo") ?? "";
  if (escopo !== ESCOPO_TODOS && !UUID.test(escopo)) return { ok: false, erro: "Escolha um ministério." };
  const chave = params.get("periodo") ?? "este-mes";
  const periodo = calcularPeriodo(chave, hoje, { de: params.get("de") ?? "", ate: params.get("ate") ?? "" });
  if (!periodo.ok) return { ok: false, erro: periodo.erro };
  return { ok: true, pedido: { escopo, chave, de: periodo.de, ate: periodo.ate } };
}
