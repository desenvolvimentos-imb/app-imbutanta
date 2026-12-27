// A lista no computador (≥ 768 px): tabela agrupada por dia — 029. No celular aparece a lista de cartões (só uma das duas fica visível por vez).
import Link from "next/link";
import { CartaoDeAtividade } from "./CartaoDeAtividade";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { agruparPorDia, fraseDaAtividade, horaDeBrasilia } from "@/lib/historico/frase";
import { rotuloDaAcao, rotuloDaArea } from "@/lib/historico/rotulos";
import type { LinhaDoHistorico } from "@/lib/historico/tipos";

export function ListaDoHistorico({ linhas }: { linhas: LinhaDoHistorico[] }) {
  const grupos = agruparPorDia(linhas);
  return (
    <div data-testid="lista-historico" className="flex flex-col gap-6">
      {grupos.map((g) => (
        <section key={g.dia} aria-labelledby={`dia-${g.dia}`} className="flex flex-col gap-2">
          <h2 id={`dia-${g.dia}`} className="text-[17px] font-bold text-tinta">
            {g.rotulo}
          </h2>
          <ul className={`${CLASSES_LINHAS} md:hidden`}>
            {g.linhas.map((l) => (
              <li key={l.id}>
                <CartaoDeAtividade linha={l} />
              </li>
            ))}
          </ul>
          <div className="hidden overflow-hidden rounded-cartao border border-borda bg-superficie md:block">
            <table className="w-full table-fixed border-collapse text-left text-[15px]">
              <caption className="sr-only">Atividades de {g.rotulo}</caption>
              <thead className="bg-cabecalho-tabela text-sm text-tinta-suave">
                <tr>
                  <th scope="col" className="w-16 px-3 py-2 font-semibold">Hora</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Atividade</th>
                  <th scope="col" className="w-44 px-3 py-2 font-semibold">Área e ministério</th>
                </tr>
              </thead>
              <tbody>
                {g.linhas.map((l) => (
                  <tr key={l.id} className="border-t border-borda">
                    <td className="px-3 py-2 tabular-nums">{horaDeBrasilia(l.criado_em)}</td>
                    <th scope="row" className="break-words px-3 py-2 font-normal">
                      <Link href={`/historico/${l.id}`} className="text-tinta underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-marca">
                        {fraseDaAtividade(l)}
                      </Link>
                      <span className="sr-only"> ({rotuloDaAcao(l.acao)})</span>
                    </th>
                    <td className="break-words px-3 py-2">
                      {rotuloDaArea(l.area)}
                      {l.ministerio_nome && <span className="block text-sm text-tinta-suave">{l.ministerio_nome}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
