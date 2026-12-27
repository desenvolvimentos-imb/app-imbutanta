// O fim das telas de lista (arquivados, gestão e afins). No celular, o "Gerenciar" da área fica aqui, e não no topo, para o
// conteúdo aparecer primeiro; no computador ele continua na linha do título (AbasDeSecao). Quem vê o quê vem de `acoesDaArea`.
import Link from "next/link";
import type { ReactNode } from "react";
import { classesBotao } from "@/components/estilos-botao";
import type { AreaComAbas, Contexto } from "@/lib/navegacao/definicao";
import { acoesDaArea } from "@/lib/navegacao/menu";

export function RodapeDaArea({ area, rota, contexto, children }: { area: AreaComAbas; rota: string; contexto: Contexto; children?: ReactNode }) {
  const acoes = acoesDaArea(area, contexto).filter((a) => a.celular === "fim" && (!a.abas || a.abas.includes(rota)));
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 empty:hidden">
      {children}
      {acoes.map((a) => (
        <Link key={a.href} href={a.href} className={`${classesBotao("link")} inline-flex items-center lg:hidden`}>
          {a.rotulo}
        </Link>
      ))}
    </div>
  );
}
