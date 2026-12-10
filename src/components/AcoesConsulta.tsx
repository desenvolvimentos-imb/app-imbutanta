"use client";
// Fechar e reabrir a consulta. Reabrir com prazo vencido pede um novo prazo ou a remoção do prazo
// (RF-008); sem prazo vencido, é um toque.
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { Opcao } from "@/components/base/Opcao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";

type Acao = (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;

type Props = {
  ministerioId: string;
  consultaId: string;
  aberta: boolean;
  prazoVencido: boolean;
  hoje: string;
  fechar: Acao;
  reabrir: Acao;
};

export function AcoesConsulta({ ministerioId, consultaId, aberta, prazoVencido, hoje, fechar, reabrir }: Props) {
  const [estadoFechar, executarFechar] = useActionState<EstadoForm, FormData>(fechar, {});
  const [estadoReabrir, executarReabrir] = useActionState<EstadoForm, FormData>(reabrir, {});
  const campos = (
    <>
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="consulta" value={consultaId} />
    </>
  );

  if (aberta) {
    return (
      <form action={executarFechar} className="flex flex-col gap-3">
        <MensagemErro texto={estadoFechar.erro} />
        {campos}
        <BotaoEnviar variante="secundario" className="lg:w-auto lg:self-start lg:px-8">Fechar consulta</BotaoEnviar>
      </form>
    );
  }

  return (
    <form action={executarReabrir} className="flex flex-col gap-3">
      <MensagemErro texto={estadoReabrir.erro} />
      <MensagemInfo texto={estadoReabrir.info} />
      {campos}
      {prazoVencido && (
        <fieldset className="flex min-w-0 flex-col gap-3 rounded-cartao border-2 border-atencao-texto bg-atencao-fundo p-4">
          <legend className="px-1 text-base font-extrabold text-atencao-texto">O prazo desta consulta já passou</legend>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="novo_prazo" className={`${CLASSES_ROTULO} text-atencao-texto`}>Novo prazo</label>
            <input id="novo_prazo" name="novo_prazo" type="date" min={hoje} className={CLASSES_CAMPO} />
          </div>
          <Opcao tipo="caixa" name="remover_prazo" value="1" rotulo="Reabrir sem prazo" />
        </fieldset>
      )}
      <BotaoEnviar tamanho="formulario" className="lg:w-auto lg:self-start lg:px-8">Reabrir consulta</BotaoEnviar>
    </form>
  );
}
