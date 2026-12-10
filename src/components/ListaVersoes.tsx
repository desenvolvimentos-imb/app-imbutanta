// Versões publicadas das regras, da mais recente para a mais antiga (006, RF-023): número, data, quem
// publicou e a nota; a vigente vem marcada. Cada uma é um cartão-link que leva à tela que mostra o que mudou.
import { Cartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import type { ResumoDeVersao } from "@/lib/louvor/dados";

export function ListaVersoes({ versoes, base }: { versoes: ResumoDeVersao[]; base: string }) {
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {versoes.map((v, i) => (
        <li key={v.numero}>
          <Cartao como="a" href={`${base}/historico/${v.numero}`} variante="acao" className="h-full">
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-titulo text-lg font-extrabold">Versão {v.numero}</span>
                {i === 0 && <Etiqueta tom="sucesso" icone="confirmar">Vigente</Etiqueta>}
              </span>
              <span className="text-base text-tinta-suave">
                Publicada em {dataHoraBrasileira(v.publicadaEm)}{v.publicadaPorNome ? ` por ${v.publicadaPorNome}` : ""}
              </span>
              {v.nota && <span className="text-base text-tinta">Nota: {v.nota}</span>}
            </span>
            <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
          </Cartao>
        </li>
      ))}
    </ul>
  );
}
