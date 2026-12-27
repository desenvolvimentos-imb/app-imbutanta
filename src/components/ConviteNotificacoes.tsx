"use client";
// Convite curto na tela inicial (feature 015, RF-032). NUNCA abre o pedido de autorização do sistema: só leva a "Preferências de notificações", onde a explicação vem antes.
import Link from "next/link";
import { useState, useTransition } from "react";
import { dispensarConvite } from "@/app/(app)/conta/notificacoes/actions";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { classesBotao } from "@/components/estilos-botao";

export function ConviteNotificacoes() {
  const [visivel, setVisivel] = useState(true);
  const [ocupado, iniciar] = useTransition();
  const [recusou, setRecusou] = useState<boolean | null>(null); // qual botão foi tocado
  if (!visivel) return null;

  function dispensar(recusar: boolean) {
    if (ocupado) return;
    setRecusou(recusar);
    iniciar(async () => {
      const r = await dispensarConvite(recusar);
      if (r.ok) setVisivel(false);
    });
  }

  return (
    <section aria-labelledby="titulo-convite" className="flex flex-col gap-3 rounded-cartao border border-marca bg-marca-clara p-4">
      <h2 id="titulo-convite" className="text-[17px] leading-snug">
        Receba suas notificações na tela do aparelho
      </h2>
      <p className="text-base text-tinta">Assim você fica sabendo na hora de uma escala nova ou de um pedido de troca, mesmo com o app fechado.</p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link href="/conta/notificacoes" className={`${classesBotao("secundario")} sm:!w-auto`}>
          Ver como ativar
        </Link>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <BotaoDeAcao variante="secundario" ocupado={ocupado && recusou === false} textoOcupado="Guardando..." disabled={ocupado && recusou === true} onClick={() => dispensar(false)} className="sm:!w-auto">
            Agora não
          </BotaoDeAcao>
          <BotaoDeAcao variante="secundario" ocupado={ocupado && recusou === true} textoOcupado="Guardando..." disabled={ocupado && recusou === false} onClick={() => dispensar(true)} className="sm:!w-auto">
            Não quero
          </BotaoDeAcao>
        </div>
      </div>
    </section>
  );
}
