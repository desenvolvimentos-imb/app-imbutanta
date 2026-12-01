// Situação do mês na conferência: ícone + texto + cor (nunca só a cor, WCAG).
import type { SituacaoDoMes } from "@/lib/louvor/tipos";

const ESTILO: Record<SituacaoDoMes, { texto: string; icone: string; classes: string }> = {
  sem_pendencias: { texto: "Sem pendências", icone: "✓", classes: "border-green-800 bg-green-50 text-green-950" },
  com_excecoes_do_lider: { texto: "Com exceções do líder", icone: "!", classes: "border-amber-800 bg-amber-50 text-amber-950" },
  com_pendencias: { texto: "Com pendências", icone: "✕", classes: "border-red-800 bg-red-50 text-red-950" },
};

export function SeloSituacaoMes({ situacao }: { situacao: SituacaoDoMes }) {
  const e = ESTILO[situacao];
  return (
    <span className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-lg font-bold ${e.classes}`}>
      <span aria-hidden="true">{e.icone}</span>
      {e.texto}
    </span>
  );
}
