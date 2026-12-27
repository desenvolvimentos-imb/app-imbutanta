// Uma atividade numa linha (celular) — 029. A linha inteira é UM link para o detalhe. Vai dentro de um cartão `CLASSES_LINHAS`.
import Link from "next/link";
import { CLASSES_LINHA } from "@/components/base/Cartao";
import { fraseDaAtividade, horaDeBrasilia } from "@/lib/historico/frase";
import { rotuloDaArea } from "@/lib/historico/rotulos";
import type { LinhaDoHistorico } from "@/lib/historico/tipos";

export function CartaoDeAtividade({ linha }: { linha: LinhaDoHistorico }) {
  const frase = fraseDaAtividade(linha);
  return (
    <Link href={`/historico/${linha.id}`} aria-label={`${frase}, às ${horaDeBrasilia(linha.criado_em)}. Ver detalhe`} className={`${CLASSES_LINHA} min-w-0 flex-col !items-start !justify-center !gap-0.5 break-words`}>
      <span className="block min-w-0 max-w-full break-words text-[15px] font-semibold leading-snug text-tinta">{frase}</span>
      <span className="block min-w-0 max-w-full break-words text-[13px] text-tinta-suave">
        {horaDeBrasilia(linha.criado_em)} · {rotuloDaArea(linha.area)}
        {linha.ministerio_nome ? ` · ${linha.ministerio_nome}` : ""}
      </span>
    </Link>
  );
}
