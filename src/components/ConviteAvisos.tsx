"use client";
// Convite curto na tela inicial (feature 015, RF-032). NUNCA abre o pedido de autorização do sistema: só leva a "Preferências de avisos", onde a explicação vem antes.
import Link from "next/link";
import { useState, useTransition } from "react";
import { dispensarConvite } from "@/app/(app)/conta/avisos/actions";
import { classesBotao } from "@/components/estilos-botao";

export function ConviteAvisos() {
  const [visivel, setVisivel] = useState(true);
  const [ocupado, iniciar] = useTransition();
  if (!visivel) return null;

  function dispensar(recusar: boolean) {
    iniciar(async () => {
      const r = await dispensarConvite(recusar);
      if (r.ok) setVisivel(false);
    });
  }

  return (
    <section aria-labelledby="titulo-convite" className="flex flex-col gap-3 rounded-cartao border border-marca bg-marca-clara p-4">
      <h2 id="titulo-convite" className="text-[17px] leading-snug">
        Receba seus avisos na tela do aparelho
      </h2>
      <p className="text-base text-tinta">Assim você fica sabendo na hora de uma escala nova ou de um pedido de troca, mesmo com o app fechado.</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href="/conta/avisos" className={`${classesBotao("primario")} sm:!w-auto`}>
          Ver como ativar
        </Link>
        <button type="button" disabled={ocupado} onClick={() => dispensar(false)} className={`${classesBotao("secundario")} sm:!w-auto`}>
          Agora não
        </button>
        <button type="button" disabled={ocupado} onClick={() => dispensar(true)} className={`${classesBotao("secundario")} sm:!w-auto`}>
          Não quero
        </button>
      </div>
    </section>
  );
}
