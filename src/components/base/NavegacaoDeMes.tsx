// Navegação de mês única (028): Agenda e Resultado do mês usam a mesma. No celular o nome do mês fica numa linha e, abaixo, os dois
// botões (e o "Hoje", quando o mês exibido não é o atual); no computador, "anterior", o nome e "próximo" na mesma linha, com o
// "Hoje" junto. Só CSS (`order` e `grid`), nunca troca de componente por largura (docs/navegacao-e-padroes.md, seção 3).
// `atalho` é o campo opcional para saltar a um mês distante (Resultado do mês).
import Link from "next/link";
import type { ReactNode } from "react";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";

type Props = {
  /** Nome do mês já formatado ("Dezembro de 2026"). */
  nomeDoMes: string;
  anteriorHref: string;
  proximoHref: string;
  /** Só quando o mês exibido não é o atual. */
  hojeHref?: string;
  /** Campo para pular a um mês distante, mostrado abaixo da navegação. */
  atalho?: ReactNode;
  rotulo?: string;
};

const BOTAO = `${classesBotao("secundario")} !w-auto gap-1.5`;

export function NavegacaoDeMes({ nomeDoMes, anteriorHref, proximoHref, hojeHref, atalho, rotulo = "Mês" }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label={rotulo} className="grid grid-cols-2 gap-2 lg:flex lg:items-center lg:gap-3">
        <h2
          aria-live="polite"
          className="col-span-2 text-center font-titulo text-xl font-extrabold first-letter:uppercase lg:order-2 lg:col-span-1 lg:min-w-56"
        >
          {nomeDoMes}
        </h2>
        <Link href={anteriorHref} scroll={false} aria-label="Mês anterior" className={`${BOTAO} lg:order-1`}>
          <Icone nome="seta" tamanho={20} className="rotate-180" />
          Anterior
        </Link>
        <Link href={proximoHref} scroll={false} aria-label="Próximo mês" className={`${BOTAO} lg:order-3`}>
          Próximo
          <Icone nome="seta" tamanho={20} />
        </Link>
        {hojeHref && (
          <Link
            href={hojeHref}
            scroll={false}
            aria-label="Hoje"
            className={`${classesBotao("link")} col-span-2 justify-center lg:order-4 lg:col-span-1`}
          >
            Hoje
          </Link>
        )}
      </nav>
      {atalho}
    </div>
  );
}
