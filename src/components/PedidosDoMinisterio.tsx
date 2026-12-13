// Pedidos de entrada DESTE ministério (027): um aviso no topo da Equipe ("3 pedidos de entrada") que abre a decisão de cada um.
// Sem pedido, não aparece. Só quem gere recebe a lista (o banco já entrega só a eles).
import { PedidosDeEntrada } from "@/app/(app)/aprovacoes/pedidos";
import { Etiqueta } from "@/components/base/Etiqueta";
import type { PedidoPendente } from "@/lib/ministerios/consultas";

export function PedidosDoMinisterio({ pedidos }: { pedidos: PedidoPendente[] }) {
  if (pedidos.length === 0) return null;
  return (
    <details className="group rounded-cartao border-2 border-marca bg-marca-clara px-4" open={pedidos.length <= 2}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 text-base font-extrabold text-marca [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{pedidos.length === 1 ? "1 pedido de entrada" : `${pedidos.length} pedidos de entrada`}</span>
        <Etiqueta>Decidir</Etiqueta>
      </summary>
      <div className="flex flex-col gap-3 pb-4">
        <PedidosDeEntrada pedidos={pedidos} />
      </div>
    </details>
  );
}
