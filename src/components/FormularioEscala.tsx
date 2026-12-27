"use client";
// Formulário de escala: culto (031) ou nome, data e horário, e a observação. Serve para criar e para editar.
import { useActionState, useState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import Link from "next/link";
import { Campo } from "@/components/Campo";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { Icone } from "@/components/base/Icone";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { AcoesDoFormulario } from "@/components/padroes/FormularioEmSecoes";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { CultoParaEscala } from "@/lib/cultos/tipos";
import { formatarDataHora } from "@/lib/escalas/datas";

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
  /** Cultos que podem ser escolhidos (031). Com horário; quem chama inclui o culto atual da escala. */
  cultos?: CultoParaEscala[];
  /** Culto em que a escala está ligada hoje. */
  cultoAtual?: string;
  /** Ao criar: o culto que já chega escolhido (035). */
  cultoInicial?: string;
};

export function FormularioEscala({ acao, ministerioId, escalaId, inicial, rotuloBotao, cancelarHref, alertaRespostas, cultos = [], cultoAtual = "", cultoInicial }: Props) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(acao, {});
  const v = estado.valores ?? inicial;
  const [culto, setCulto] = useState(cultoInicial ?? cultoAtual);
  const escolhido = cultos.find((c) => c.ocorrencia_id === culto);
  return (
    <form action={executar} noValidate className="flex flex-col gap-4">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      {escalaId && <input type="hidden" name="escala" value={escalaId} />}
      {cultos.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="culto" className={CLASSES_ROTULO}>Culto</label>
          <input type="hidden" name="culto_atual" value={cultoAtual} />
          <select id="culto" name="culto" value={culto} onChange={(e) => setCulto(e.target.value)} className={CLASSES_CAMPO}>
            <option value="">Não é um culto (ensaio, reunião...)</option>
            {cultos.map((c) => (
              <option key={c.ocorrencia_id} value={c.ocorrencia_id}>
                {formatarDataHora(c.data, c.hora_inicio ?? "")} · {c.titulo}
              </option>
            ))}
          </select>
        </div>
      )}
      <Campo key={escolhido && !escalaId ? "do-culto" : "livre"} nome="evento" rotulo="Nome do evento" erro={estado.erros?.evento}
             defaultValue={v?.evento} obrigatorio={!(escolhido && !escalaId)} maxLength={80} />
      {escolhido ? (
        <>
          {!escalaId && <p className="text-base text-tinta-suave">Sem nome, a escala usa o nome do culto. A data e o horário vêm dele.</p>}
          {escalaId && <p className="text-base text-tinta-suave">A data e o horário vêm do culto.</p>}
          <input type="hidden" name="data" value={escolhido.data} />
          <input type="hidden" name="horario" value={escolhido.hora_inicio?.slice(0, 5) ?? ""} />
        </>
      ) : (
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
      )}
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
