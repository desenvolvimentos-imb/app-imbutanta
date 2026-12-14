// Tabela que vira lista empilhada no celular (feature 020, RF-029): sem rolagem horizontal obrigatória. No computador é uma tabela com cabeçalhos e legenda, que
// usa a largura sem esticar as linhas. Desde a 028 é o `EnvelopeDeTabela` (título dentro, cabeçalho único, primeira coluna e números alinhados); este arquivo só
// adapta as colunas e as linhas dos relatórios a ele. Componente puro (sem estado): vale na tela, na impressão e no servidor.
import type { ReactNode } from "react";
import { EnvelopeDeTabela, type PropsDoEnvelope } from "@/components/padroes/EnvelopeDeTabela";

export type ColunaTabela = { chave: string; titulo: string; /** Coluna de números: alinhada à direita. */ numerica?: boolean };
export type LinhaTabela = { chave: string; celulas: Record<string, ReactNode> };

type Props = {
  titulo: string;
  legenda: string;
  colunas: ColunaTabela[];
  linhas: LinhaTabela[];
  vazio?: string;
} & Pick<PropsDoEnvelope<LinhaTabela>, "intro" | "testId" | "className" | "idDoTitulo" | "classeDoTitulo">;

export function TabelaEmpilhavel({ titulo, legenda, colunas, linhas, vazio, ...resto }: Props) {
  return (
    <EnvelopeDeTabela<LinhaTabela>
      titulo={titulo}
      legenda={legenda}
      colunas={colunas.map((c) => ({ id: c.chave, rotulo: c.titulo, numerica: c.numerica, celula: (l: LinhaTabela) => l.celulas[c.chave] }))}
      linhas={linhas}
      chave={(l) => l.chave}
      vazio={vazio}
      {...resto}
    />
  );
}
