"use client";
// Formulários de quem organiza o culto (031): observações e equipe que não serve.
import { useActionState } from "react";
import { marcarEquipe, salvarObservacoes } from "@/app/(app)/cultos/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { MAX_OBSERVACOES_CULTO } from "@/lib/cultos/tipos";

export function FormularioObservacoes({ culto, inicial }: { culto: string; inicial: string }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(salvarObservacoes, {});
  const valor = estado.valores?.observacoes ?? inicial;
  return (
    <form action={executar} className="flex flex-col gap-3" key={`${valor}-${estado.info ?? ""}`}>
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="culto" value={culto} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="observacoes" className={CLASSES_ROTULO}>Escrever observações</label>
        <textarea id="observacoes" name="observacoes" rows={4} maxLength={MAX_OBSERVACOES_CULTO} defaultValue={valor}
                  aria-describedby="observacoes-dica" className={`${CLASSES_CAMPO} py-3`} />
        <p id="observacoes-dica" className={CLASSES_DICA}>
          Só quem pode ver esta página lê. Não registre dados pessoais sensíveis (saúde, família, situação de alguém), principalmente de crianças.
        </p>
      </div>
      <BotaoEnviar variante="secundario" className="lg:w-auto lg:self-start lg:px-8">Salvar observações</BotaoEnviar>
    </form>
  );
}

export function BotaoDaEquipe({ culto, ministerio, nome, serve }: { culto: string; ministerio: string; nome: string; serve: boolean }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(marcarEquipe, {});
  return (
    <form action={executar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <input type="hidden" name="culto" value={culto} />
      <input type="hidden" name="ministerio" value={ministerio} />
      <input type="hidden" name="serve" value={serve ? "1" : "0"} />
      <BotaoEnviar variante="secundario" textoEnviando="Salvando..." aria-label={serve ? `${nome} volta a servir neste culto` : `${nome} não serve neste culto`}>
        {serve ? "Volta a servir" : "Não serve neste culto"}
      </BotaoEnviar>
    </form>
  );
}
