"use client";
// Convite curto na tela inicial (feature 015, RF-032). NUNCA abre o pedido de autorização do sistema: só leva a "Preferências de avisos", onde a explicação vem antes.
import Link from "next/link";
import { useState, useTransition } from "react";
import { dispensarConvite } from "@/app/(app)/conta/avisos/actions";

const botao = "min-h-11 rounded-lg px-4 py-2 text-lg font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";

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
    <section aria-labelledby="titulo-convite" className="flex flex-col gap-3 rounded-lg border border-blue-900 bg-blue-50 p-4">
      <h2 id="titulo-convite" className="text-lg font-semibold">
        Receba seus avisos na tela do aparelho
      </h2>
      <p className="text-base text-slate-900">Assim você fica sabendo na hora de uma escala nova ou de um pedido de troca, mesmo com o app fechado.</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/conta/avisos" className={`${botao} inline-flex items-center bg-blue-900 text-white`}>
          Ver como ativar
        </Link>
        <button type="button" disabled={ocupado} onClick={() => dispensar(false)} className={`${botao} border border-slate-500`}>
          Agora não
        </button>
        <button type="button" disabled={ocupado} onClick={() => dispensar(true)} className={`${botao} border border-slate-500`}>
          Não quero
        </button>
      </div>
    </section>
  );
}
