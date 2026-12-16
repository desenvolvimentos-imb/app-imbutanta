// Uma atividade em cartão (celular) — 029. O cartão inteiro é UM link para o detalhe.
import { Cartao } from "@/components/base/Cartao";
import { fraseDaAtividade, horaDeBrasilia } from "@/lib/historico/frase";
import { rotuloDaArea } from "@/lib/historico/rotulos";
import type { LinhaDoHistorico } from "@/lib/historico/tipos";

export function CartaoDeAtividade({ linha }: { linha: LinhaDoHistorico }) {
  const frase = fraseDaAtividade(linha);
  return (
    <Cartao como="a" href={`/historico/${linha.id}`} aria-label={`${frase}, às ${horaDeBrasilia(linha.criado_em)}. Ver detalhe`} className="flex min-w-0 flex-col items-start gap-1 break-words">
      <span className="block min-w-0 max-w-full break-words text-base font-semibold leading-snug text-tinta">{frase}</span>
      <span className="block min-w-0 max-w-full break-words text-sm text-tinta-suave">
        {horaDeBrasilia(linha.criado_em)} · {rotuloDaArea(linha.area)}
        {linha.ministerio_nome ? ` · ${linha.ministerio_nome}` : ""}
      </span>
    </Cartao>
  );
}
