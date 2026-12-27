"use client";
// "Avisar a equipe" (034): a folha já aparece na hora para quem serve; notificar é decisão de quem organiza, e só quando há novidade.
import { useActionState } from "react";
import { avisarEquipe } from "@/app/(app)/cultos/acoes-folha";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { SituacaoDoAviso } from "@/lib/cultos/folha";

const TEXTOS: Record<SituacaoDoAviso["situacao"], string> = {
  vazia: "",
  encerrada: "",
  nova: "Quem serve neste culto já vê a folha, mas ainda não foi notificado.",
  mudou: "A folha mudou depois do último aviso.",
  avisada: "A equipe já foi avisada e nada mudou desde então.",
};

export function AvisarEquipe({ culto, situacao }: { culto: string; situacao: SituacaoDoAviso["situacao"] }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(avisarEquipe, {});
  if (!TEXTOS[situacao]) return null;
  return (
    <form action={executar} className="flex flex-col gap-2" data-testid="avisar-equipe">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="culto" value={culto} />
      {!(estado.info && situacao === "avisada") && <p className="text-[15px] text-tinta-suave">{TEXTOS[situacao]}</p>}
      {situacao !== "avisada" && <BotaoEnviar textoEnviando="Avisando...">Avisar a equipe</BotaoEnviar>}
    </form>
  );
}
