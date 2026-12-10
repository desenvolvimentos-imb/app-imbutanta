// Barra de progresso com o número SEMPRE ao lado ("3 de 5"): o tamanho da barra sozinho não diz quanto falta a quem não enxerga bem.
// O trilho é decorativo; quem anuncia o progresso é o `role="progressbar"`.
export function BarraDeProgresso({ valor, total, rotulo, mostrarTexto = true, textoDoValor, className = "" }: { valor: number; total: number; rotulo: string; mostrarTexto?: boolean; /** Como o leitor de tela lê o valor (padrão: "3 de 5"). */ textoDoValor?: string; className?: string }) {
  const seguro = Math.min(Math.max(valor, 0), Math.max(total, 0));
  const percentual = total > 0 ? Math.round((seguro / total) * 100) : 0;
  return (
    <div className={`flex items-center gap-3 ${className}`.trim()}>
      <div
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={seguro}
        aria-valuetext={textoDoValor ?? `${seguro} de ${total}`}
        className="h-2 flex-1 overflow-hidden rounded-full bg-trilho-barra"
      >
        <div className="h-full rounded-full bg-marca" style={{ width: `${percentual}%` }} />
      </div>
      {mostrarTexto && (
        <span aria-hidden="true" className="shrink-0 text-sm font-bold text-tinta-suave">
          {seguro} de {total}
        </span>
      )}
    </div>
  );
}
