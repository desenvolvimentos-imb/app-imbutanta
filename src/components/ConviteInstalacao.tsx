"use client";
// Cartão do Início "Instale o app no seu aparelho" (feature 025, RF-005 a RF-007). Decide no navegador, depois do primeiro desenho: não faz consulta ao servidor.
// Nada aparece no computador nem com o app já aberto como instalado. "Agora não" volta em 30 dias; "Não quero instalar" nunca mais.
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { useDeteccao, useEstadoInstalacao } from "@/components/useInstalacao";
import { devoMostrarConvite } from "@/lib/instalacao/convite";
import { gravarEstadoLocal } from "@/lib/instalacao/estado";
import { TEXTOS } from "@/lib/instalacao/mensagens";

export function ConviteInstalacao() {
  const deteccao = useDeteccao();
  const estado = useEstadoInstalacao();
  if (!deteccao || !devoMostrarConvite({ aparelho: deteccao.aparelho, emTelaCheia: deteccao.emTelaCheia, estado }, new Date())) return null;

  return (
    <section aria-labelledby="titulo-convite-instalacao" className="flex flex-col gap-3 rounded-cartao border border-marca bg-marca-clara p-4">
      <h2 id="titulo-convite-instalacao" className="text-[17px] leading-snug">
        {TEXTOS.conviteTitulo}
      </h2>
      <p className="text-base text-tinta">{TEXTOS.conviteCorpo}</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href="/instalar" className={`${classesBotao("secundario")} sm:!w-auto`}>
          {TEXTOS.verComoInstalar}
        </Link>
        <button type="button" className={`${classesBotao("secundario")} sm:!w-auto`} onClick={() => gravarEstadoLocal({ dispensadoEm: new Date().toISOString() })}>
          {TEXTOS.agoraNao}
        </button>
        <button type="button" className={`${classesBotao("secundario")} sm:!w-auto`} onClick={() => gravarEstadoLocal({ naoQuero: true })}>
          {TEXTOS.naoQueroInstalar}
        </button>
      </div>
    </section>
  );
}
