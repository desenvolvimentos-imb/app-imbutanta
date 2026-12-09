// Barra simples em CSS (feature 020, decisão D8): sem biblioteca de gráficos. O texto com o percentual vem sempre junto, e a mesma informação está na tabela ou no
// cartão ao lado, para leitor de tela e para quem prefere números. Sem base (`null`), não desenha nada.
export function BarraPercentual({ rotulo, percentual }: { rotulo: string; percentual: number | null }) {
  if (percentual === null) return null;
  const largura = Math.min(100, Math.max(0, percentual));
  return (
    <div className="flex flex-col gap-1">
      <div role="img" aria-label={`${rotulo}: ${percentual}%`} className="h-3 w-full overflow-hidden rounded-full border border-slate-500 bg-white">
        <div className="h-full bg-blue-900" style={{ width: `${largura}%` }} />
      </div>
      <p className="text-sm text-slate-800">
        {rotulo}: <strong>{percentual}%</strong>
      </p>
    </div>
  );
}
