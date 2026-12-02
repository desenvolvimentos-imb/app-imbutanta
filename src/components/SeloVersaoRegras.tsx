// Faixa "Regras: versão N, de <data>" (RF-025): mostra, no resultado da geração, nas limitações e na
// conferência, com qual versão das regras o resultado foi feito. Ícone + texto (nunca só cor).
import { dataBrasileira } from "@/lib/louvor/formato";

export function SeloVersaoRegras({ numero, publicadaEm }: { numero: number; publicadaEm: string }) {
  return (
    <p className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-500 bg-slate-100 px-3 py-1 text-sm font-medium text-slate-900">
      <span aria-hidden="true">📘</span>
      Regras: versão {numero}, de {dataBrasileira(publicadaEm)}
    </p>
  );
}
