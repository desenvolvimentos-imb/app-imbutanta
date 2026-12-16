// Uma atividade em cartão (celular) — 029. O cartão inteiro é UM link para o detalhe.
import { Cartao } from "@/components/base/Cartao";
import { fraseDaAtividade, horaDeBrasilia } from "@/lib/historico/frase";
import { rotuloDaArea } from "@/lib/historico/rotulos";
import type { LinhaDoHistorico } from "@/lib/historico/tipos";

export function CartaoDeAtividade({ linha }: { linha: LinhaDoHistorico }) {
  const frase = fraseDaAtividade(linha);
  return (
    <Cartao como="a" href={`/historico/${linha.id}`} aria-label={`${frase}, às ${horaDeBrasilia(linha.criado_em)}. Ver detalhe`} className="flex-col items-start gap-1">
      <span className="text-base font-semibold text-tinta">{frase}</span>
      <span className="text-sm text-tinta-suave">
        {horaDeBrasilia(linha.criado_em)} · {rotuloDaArea(linha.area)}
        {linha.ministerio_nome ? ` · ${linha.ministerio_nome}` : ""}
      </span>
    </Cartao>
  );
}
