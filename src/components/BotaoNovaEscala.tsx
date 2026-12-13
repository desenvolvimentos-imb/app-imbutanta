"use client";
// Botão único "Nova escala" (027). Sem geração, leva direto à montagem à mão. Com geração, abre uma folha com as duas formas:
// "Montar à mão" ou "Gerar a partir da disponibilidade". Só quem gere vê este botão (a tela decide; o banco confere de novo).
import Link from "next/link";
import { useState } from "react";
import { Icone } from "@/components/base/Icone";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { classesBotao } from "@/components/estilos-botao";

export function BotaoNovaEscala({ ministerioId, temGeracao }: { ministerioId: string; temGeracao: boolean }) {
  const [aberta, setAberta] = useState(false);
  const classes = `${classesBotao("primario")} lg:w-auto lg:px-8`;
  const mao = `/ministerios/${ministerioId}/escalas/nova`;
  if (!temGeracao) return <Link href={mao} className={classes}>Nova escala</Link>;
  return (
    <>
      <button type="button" onClick={() => setAberta(true)} className={classes}>Nova escala</button>
      <FolhaDeAcoes aberta={aberta} titulo="Nova escala" aoFechar={() => setAberta(false)}>
        <ul className="flex flex-col gap-2 pb-2">
          <li>
            <Link href={mao} className="flex min-h-16 items-center gap-3 rounded-cartao border border-borda px-4 py-3 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-bold">Montar à mão</span>
                <span className="text-sm text-tinta-suave">Escolher você mesmo quem entra em cada vaga</span>
              </span>
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </Link>
          </li>
          <li>
            <Link href={`/ministerios/${ministerioId}/louvor/gerar`} className="flex min-h-16 items-center gap-3 rounded-cartao border-2 border-marca bg-marca-clara px-4 py-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-bold">Gerar a partir da disponibilidade</span>
                <span className="text-sm text-tinta-suave">Cria rascunhos pelas regras e pela consulta de disponibilidade</span>
              </span>
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </Link>
          </li>
        </ul>
      </FolhaDeAcoes>
    </>
  );
}
