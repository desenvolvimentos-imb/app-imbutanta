"use client";
// Restaurar uma versão antiga (006): cria a versão em edição igual a ela, para testar e publicar de novo; a
// vigente não muda. Quando já existe uma edição, ela seria substituída: a tela pede confirmação primeiro.
import { useActionState } from "react";
import { restaurarVersao } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoRestaurar } from "@/lib/louvor/estado";
import { BotaoEnviar } from "./Botao";
import { MensagemErro } from "./MensagemErro";

export function RestaurarVersao({ ministerioId, numero }: { ministerioId: string; numero: number }) {
  const [estado, acao] = useActionState<EstadoRestaurar, FormData>(restaurarVersao, {});
  return (
    <form action={acao} className="flex flex-col gap-3">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="numero" value={numero} />
      <MensagemErro texto={estado.erro} />
      {estado.pedirConfirmacao ? (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-950">
          <p>A versão em edição será substituída pelas regras da versão {numero}. A versão vigente não muda.</p>
          <BotaoEnviar variante="perigo" name="confirmou" value="1">Substituir a edição pela versão {numero}</BotaoEnviar>
        </div>
      ) : (
        <BotaoEnviar variante="secundario">Restaurar a versão {numero}</BotaoEnviar>
      )}
    </form>
  );
}
