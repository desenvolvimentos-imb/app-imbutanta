"use client";
// Formulário de consulta: título, mensagem e prazo; ao criar, também as datas. Serve para criar e
// para editar (na edição as datas são geridas à parte, na própria tela da consulta).
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import Link from "next/link";
import { Campo } from "@/components/Campo";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { AcoesDoFormulario } from "@/components/padroes/FormularioEmSecoes";
import { SeletorDatas } from "@/components/SeletorDatas";
import type { CultoParaEscala } from "@/lib/cultos/tipos";
import type { EstadoForm } from "@/lib/auth/estado-form";

type Props = {
  acao: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  ministerioId: string;
  hoje: string;
  /** Presente ao editar. */
  consultaId?: string;
  inicial?: { titulo: string; mensagem: string; prazo: string | null };
  rotuloBotao: string;
  /** Ao CRIAR: para onde "Cancelar" volta; com ele os botões ficam na barra fixa (021). Ao editar (dentro da tela da consulta) fica o botão no fim do formulário. */
  cancelarHref?: string;
  /** Cultos que podem entrar na consulta (031), ao criar. */
  cultos?: CultoParaEscala[];
};

export function FormularioConsulta({ acao, ministerioId, hoje, consultaId, inicial, rotuloBotao, cancelarHref, cultos }: Props) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(acao, {});
  const v = estado.valores ?? (inicial ? { titulo: inicial.titulo, mensagem: inicial.mensagem, prazo: inicial.prazo ?? "" } : undefined);
  const chave = consultaId ? JSON.stringify(inicial) : "nova";
  return (
    <form action={executar} noValidate className="flex flex-col gap-4" key={chave + (estado.info ?? "")}>
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      {consultaId && <input type="hidden" name="consulta" value={consultaId} />}
      <Campo nome="titulo" rotulo="Título" dica='Ex.: "Escala de dezembro"' erro={estado.erros?.titulo} defaultValue={v?.titulo} maxLength={80} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="mensagem" className={CLASSES_ROTULO}>Mensagem para os participantes (opcional)</label>
        <textarea id="mensagem" name="mensagem" rows={3} maxLength={500} defaultValue={v?.mensagem}
                  className={`${CLASSES_CAMPO} py-3`} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="prazo" className={CLASSES_ROTULO}>Prazo para responder (opcional)</label>
        <input id="prazo" name="prazo" type="date" min={hoje} defaultValue={v?.prazo}
               aria-describedby="prazo-dica"
               className={CLASSES_CAMPO} />
        <p id="prazo-dica" className={CLASSES_DICA}>A consulta fecha sozinha ao fim desse dia.</p>
      </div>
      {!consultaId && <SeletorDatas hoje={hoje} cultos={cultos} />}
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
