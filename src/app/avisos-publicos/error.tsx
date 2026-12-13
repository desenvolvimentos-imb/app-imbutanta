"use client";
// Falha ao ler os avisos públicos (ex.: o banco não responde): mensagem simples e uma saída.
// Diferente do "aviso não disponível" (404): aqui o problema é nosso, e tentar de novo pode resolver. Por isso a faixa é
// de ATENÇÃO (âmbar, com ícone e texto), nunca vermelha: a pessoa não errou nada.
import { useEffect } from "react";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";

export default function ErroAvisosPublicos({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Avisos</h1>
      <p
        role="alert"
        className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base font-medium text-atencao-texto"
      >
        <Icone nome="alerta" tamanho={22} className="mt-px" />
        <span>Não foi possível carregar os avisos agora.</span>
      </p>
      <button type="button" onClick={() => retry()} className={classesBotao("primario")}>
        Tentar de novo
      </button>
    </div>
  );
}
