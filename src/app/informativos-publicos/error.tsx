"use client";
// Falha ao ler os informativos públicos (ex.: o banco não responde): mensagem simples e uma saída.
// Diferente do "informativo não disponível" (404): aqui o problema é nosso, e tentar de novo pode resolver.
import { useEffect } from "react";

export default function ErroInformativosPublicos({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Informativos</h1>
      <p role="alert" className="text-lg">
        Não foi possível carregar os informativos agora.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Tentar de novo
      </button>
    </div>
  );
}
