import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASSES_LINHA, CLASSES_LINHAS } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { lerHistoricoRegras } from "@/lib/louvor/dados";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Mudanças nas regras" };

// Cada mudança de regra, da mais nova para a mais antiga (006, 037). Nenhuma é apagada; tocar mostra o que mudou e deixa voltar.
export default async function PaginaHistoricoRegras({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ministerio } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/historico`);
  const versoes = await lerHistoricoRegras(ministerio.id);
  if (!versoes) notFound();

  return (
    <>
      <h1 className="text-[28px] leading-tight">Mudanças nas regras</h1>
      <ul className={CLASSES_LINHAS}>
        {versoes.map((v, i) => (
          <li key={v.numero}>
            <Link href={`/ministerios/${ministerio.id}/louvor/regras/historico/${v.numero}`} className={CLASSES_LINHA}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-bold">{dataHoraBrasileira(v.publicadaEm)}</span>
                <span className="break-words text-base text-tinta-suave">{!v.publicadaPorNome && v.numero === 1 ? "Regras com que o app começou" : [v.publicadaPorNome, v.nota].filter(Boolean).join(". ")}</span>
              </span>
              {i === 0 && <Etiqueta tom="sucesso" icone="confirmar">Valendo</Etiqueta>}
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
