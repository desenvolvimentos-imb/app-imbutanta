// Faixa "Regras: versão N, de <data>" (RF-025): mostra, no resultado da geração, nas limitações e na
// conferência, com qual versão das regras o resultado foi feito. Ícone + texto (nunca só cor).
import { Etiqueta } from "@/components/base/Etiqueta";
import { dataBrasileira } from "@/lib/louvor/formato";

export function SeloVersaoRegras({ numero, publicadaEm }: { numero: number; publicadaEm: string }) {
  return (
    <p className="w-fit">
      <Etiqueta tom="neutra" icone="livro">
        Regras: versão {numero}, de {dataBrasileira(publicadaEm)}
      </Etiqueta>
    </p>
  );
}
