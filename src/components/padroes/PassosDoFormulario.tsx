// Indicador de passos de um formulário em etapas (hoje só o cadastro): uma barra de segmentos e o texto "Passo 1 de 2".
// O texto SEMPRE aparece: a barra sozinha não diz quantos passos faltam a quem não enxerga bem.
export function PassosDoFormulario({ passo, total, rotulo = "Passos do cadastro" }: { passo: number; total: number; rotulo?: string }) {
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={1} aria-valuemax={total} aria-valuenow={passo} aria-valuetext={`Passo ${passo} de ${total}`} className="flex flex-col gap-2">
      <div aria-hidden="true" className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < passo ? "bg-marca" : "bg-trilho-barra"}`} />
        ))}
      </div>
      <p aria-hidden="true" className="text-sm font-bold text-tinta-suave">
        Passo {passo} de {total}
      </p>
    </div>
  );
}
