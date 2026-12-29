"use client";
// Publica de uma vez os rascunhos do mês. O primeiro toque diz o que vai acontecer; o segundo publica.
import { useActionState, useState } from "react";
import { publicarMes } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro } from "@/components/MensagemErro";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { classesBotao } from "@/components/estilos-botao";
import type { EstadoForm } from "@/lib/auth/estado-form";

export function PublicarMes({ ministerioId, mes, rascunhos, faltam }: { ministerioId: string; mes: string; rascunhos: number; faltam: number }) {
  const [aberta, setAberta] = useState(false);
  const [estado, acao] = useActionState<EstadoForm, FormData>(publicarMes, {});
  return (
    <>
      <button type="button" onClick={() => setAberta(true)} className={`${classesBotao("primario")} lg:w-auto`}>Publicar o mês</button>
      <FolhaDeAcoes aberta={aberta} titulo="Publicar o mês" aoFechar={() => setAberta(false)}>
        <form action={acao} className="flex flex-col gap-4">
          <input type="hidden" name="ministerio" value={ministerioId} />
          <input type="hidden" name="mes" value={mes} />
          <p className="text-base">
            {rascunhos === 1 ? "1 escala fica visível" : `${rascunhos} escalas ficam visíveis`} para a equipe, e cada pessoa escalada recebe uma notificação para confirmar.
          </p>
          {faltam > 0 && (
            <p className="text-base text-tinta-suave">{faltam === 1 ? "Ainda falta 1 pessoa." : `Ainda faltam ${faltam} pessoas.`} Dá para completar depois de publicar.</p>
          )}
          <MensagemErro texto={estado.erro} />
          <BotaoEnviar tamanho="formulario">Publicar agora</BotaoEnviar>
        </form>
      </FolhaDeAcoes>
    </>
  );
}
