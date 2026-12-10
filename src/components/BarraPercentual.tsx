// Barra simples em CSS (feature 020, decisão D8): sem biblioteca de gráficos. O texto com o percentual vem sempre junto, e a mesma informação está na tabela ou no
// cartão ao lado, para leitor de tela e para quem prefere números. Sem base (`null`), não desenha nada.
import { BarraDeProgresso } from "@/components/base/BarraDeProgresso";

export function BarraPercentual({ rotulo, percentual }: { rotulo: string; percentual: number | null }) {
  if (percentual === null) return null;
  const largura = Math.min(100, Math.max(0, percentual));
  return (
    <div className="flex flex-col gap-1">
      <BarraDeProgresso valor={largura} total={100} rotulo={rotulo} mostrarTexto={false} textoDoValor={`${percentual}%`} />
      <p className="text-sm text-tinta-suave">
        {rotulo}: <strong>{percentual}%</strong>
      </p>
    </div>
  );
}
