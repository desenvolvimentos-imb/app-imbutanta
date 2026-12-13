"use client";
// Botões que começam e descartam a versão em edição (006). Começar cria uma cópia da vigente; descartar
// pede confirmação, pois apaga o trabalho em andamento (a vigente e o histórico não mudam).
import { useActionState } from "react";
import { comecarEdicao, descartarEdicao } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { AcaoComConfirmacao } from "./AcaoComConfirmacao";
import { BotaoEnviar } from "./Botao";
import { MensagemErro } from "./MensagemErro";

export function ComecarEdicao({ ministerioId }: { ministerioId: string }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(comecarEdicao, {});
  return (
    <form action={acao} className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      <BotaoEnviar className="sm:w-fit sm:self-start sm:px-8">Começar a editar</BotaoEnviar>
    </form>
  );
}

export function DescartarEdicao({ ministerioId }: { ministerioId: string }) {
  return (
    <AcaoComConfirmacao
      rotulo="Descartar a edição" rotuloConfirmar="Descartar a edição"
      alerta="A versão em edição será apagada, com todas as alterações. A versão vigente não muda."
      acao={descartarEdicao} campos={{ ministerio: ministerioId }}
    />
  );
}
