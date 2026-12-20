// Molde das telas "logado, mas sem acesso a conteúdo" (aguardando, recusado, acesso removido): o MESMO bloco centralizado das telas vazias
// (círculo com ícone, título, frase) e, como única ação do bloco, "Sair". O que não é a situação em si (os pedidos de ministério, o
// formulário de pedir ministérios) vem em `rodape`, abaixo do bloco. "Meus dados" e "Excluir minha conta" valem em qualquer situação (LGPD).
import Link from "next/link";
import { EstadoVazio } from "./base/EstadoVazio";
import type { NomeDoIcone } from "./base/Icone";
import { classesBotao } from "./estilos-botao";
import { PaginaDeEntrada } from "./padroes/PaginaDeEntrada";
import { BotaoSair } from "./BotaoSair";
import { ExcluirConta } from "./ExcluirConta";

type Props = {
  titulo: string;
  /** `atencao` (âmbar) para "aguardando": é uma espera, não um erro. Nunca vermelho. */
  tom?: "vazio" | "atencao";
  /** Com ícone: bloco centralizado de situação. Sem ícone: tela de formulário (ex.: "Complete seu cadastro"), com título e conteúdo à esquerda. */
  icone?: NomeDoIcone;
  /** Os parágrafos da situação (cada um um `<p>`) ou, sem ícone, o formulário. */
  children: React.ReactNode;
  rodape?: React.ReactNode;
};

export function TelaSituacao({ titulo, tom = "atencao", icone, children, rodape }: Props) {
  return (
    <PaginaDeEntrada>
      {icone ? (
        <EstadoVazio tom={tom} icone={icone} titulo={titulo} nivelDoTitulo="h1" acao={<BotaoSair />}>
          {children}
        </EstadoVazio>
      ) : (
        <>
          <h1 className="text-[28px] leading-tight">{titulo}</h1>
          <div className="flex flex-col gap-4 text-base">{children}</div>
        </>
      )}
      {rodape}
      <div className="flex flex-col gap-3">
        {!icone && <BotaoSair />}
        {/* Direito do titular (LGPD): ver e baixar os próprios dados vale em qualquer situação da conta (feature 014). */}
        <p className="flex justify-center gap-2">
          <Link href="/biblia" className={`${classesBotao("link")} inline-flex items-center px-3 font-bold no-underline`}>
            Bíblia
          </Link>
          <Link href="/meus-dados" className={`${classesBotao("link")} inline-flex items-center px-3 font-bold no-underline`}>
            Meus dados
          </Link>
        </p>
        {/* Direito da LGPD: vale em qualquer situação da conta. */}
        <ExcluirConta />
      </div>
    </PaginaDeEntrada>
  );
}
