"use client";
// Formulário de escala: evento, data, horário e observação. Serve para criar e para editar.
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import Link from "next/link";
import { Campo } from "@/components/Campo";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { Icone } from "@/components/base/Icone";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { AcoesDoFormulario } from "@/components/padroes/FormularioEmSecoes";
import type { EstadoForm } from "@/lib/auth/estado-form";

type Props = {
  acao: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  ministerioId: string;
  /** Presente ao editar. */
  escalaId?: string;
  inicial?: { evento: string; data: string; horario: string; observacao: string };
  rotuloBotao: string;
  /** Ao CRIAR: para onde "Cancelar" volta. Com ele, os botões ficam na barra fixa (021); sem ele (editar dentro da tela da escala), o botão fica no fim do formulário. */
  cancelarHref?: string;
  /** Aviso mostrado ao editar uma escala publicada: mudar data ou horário zera as respostas. */
  alertaRespostas?: boolean;
};

export function FormularioEscala({ acao, ministerioId, escalaId, inicial, rotuloBotao, cancelarHref, alertaRespostas }: Props) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(acao, {});
  const v = estado.valores ?? inicial;
  return (
    <form action={executar} noValidate className="flex flex-col gap-4">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      {escalaId && <input type="hidden" name="escala" value={escalaId} />}
      <Campo nome="evento" rotulo="Nome do evento" erro={estado.erros?.evento} defaultValue={v?.evento} maxLength={80} />
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="data" className={CLASSES_ROTULO}>Data</label>
          <input id="data" name="data" type="date" required defaultValue={v?.data}
                 aria-invalid={estado.erros?.data ? true : undefined} aria-describedby={estado.erros?.data ? "data-erro" : undefined}
                 className={`${CLASSES_CAMPO} min-w-0`} />
          {estado.erros?.data && <p id="data-erro" className={CLASSES_ERRO}><Icone nome="alerta" className="size-[18px]" />{estado.erros.data}</p>}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor="horario" className={CLASSES_ROTULO}>Horário de início</label>
          <input id="horario" name="horario" type="time" required defaultValue={v?.horario?.slice(0, 5)}
                 aria-invalid={estado.erros?.horario ? true : undefined} aria-describedby={estado.erros?.horario ? "horario-erro" : undefined}
                 className={`${CLASSES_CAMPO} min-w-0`} />
          {estado.erros?.horario && <p id="horario-erro" className={CLASSES_ERRO}><Icone nome="alerta" className="size-[18px]" />{estado.erros.horario}</p>}
        </div>
      </div>
      <Campo nome="observacao" rotulo="Observação" obrigatorio={false} erro={estado.erros?.observacao}
             defaultValue={v?.observacao} maxLength={300} />
      {alertaRespostas && (
        <p className="flex items-start gap-2.5 rounded-controle bg-atencao-fundo p-3 text-[15px] text-atencao-texto">
          <Icone nome="alerta" tamanho={22} className="mt-px" />
          <span>Se você mudar a data ou o horário, as respostas de todos voltam para &quot;pendente&quot; e os pedidos de troca em andamento são cancelados.</span>
        </p>
      )}
      {cancelarHref ? (
        <AcoesDoFormulario>
          <BotaoEnviar tamanho="formulario">{rotuloBotao}</BotaoEnviar>
          <Link href={cancelarHref} className={classesBotao("secundario", "formulario")}>Cancelar</Link>
        </AcoesDoFormulario>
      ) : (
        <div className="lg:flex">
          <BotaoEnviar tamanho="formulario" className="lg:w-auto lg:px-8">{rotuloBotao}</BotaoEnviar>
        </div>
      )}
    </form>
  );
}
