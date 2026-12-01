"use client";
// Dependências entre pessoas (RF-003): "A só é escalada quando B também estiver escalada no mesmo
// culto". O banco recusa a mesma pessoa e a dependência mútua.
import { useActionState } from "react";
import { removerDependencia, salvarDependencia } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { DependenciaDeApoio, ParticipanteDeApoio } from "@/lib/louvor/dados";

function Escolha({ id, nome, rotulo, participantes }: { id: string; nome: string; rotulo: string; participantes: ParticipanteDeApoio[] }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-medium">{rotulo}</label>
      <select id={id} name={nome} defaultValue="" className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base">
        <option value="" disabled>Escolha uma pessoa</option>
        {participantes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
    </div>
  );
}

export function EditorDependencias({ ministerioId, dependencias, participantes }: {
  ministerioId: string; dependencias: DependenciaDeApoio[]; participantes: ParticipanteDeApoio[];
}) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarDependencia, {});
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? "";
  return (
    <div className="flex flex-col gap-4">
      {dependencias.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg">Nenhuma dependência cadastrada.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {dependencias.map((d) => (
            <li key={`${d.dependente_id}-${d.requerida_id}`} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
              <p className="text-base"><strong>{nomeDe(d.dependente_id)}</strong> só é escalada(o) com <strong>{nomeDe(d.requerida_id)}</strong>.</p>
              <AcaoComConfirmacao rotulo="Remover dependência" rotuloConfirmar="Confirmar remoção"
                aviso="Remover esta dependência? A pessoa poderá ser escalada sem a outra."
                acao={removerDependencia} campos={{ ministerio: ministerioId, dependente: d.dependente_id, requerida: d.requerida_id }}
                nomeAcessivel={`Remover a dependência de ${nomeDe(d.dependente_id)}`}
                nomeAcessivelConfirmar={`Confirmar remoção da dependência de ${nomeDe(d.dependente_id)}`} />
            </li>
          ))}
        </ul>
      )}
      <form action={acao} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
        <h3 className="text-lg font-semibold">Nova dependência</h3>
        <MensagemErro texto={estado.erro} />
        <MensagemInfo texto={estado.info} />
        <input type="hidden" name="ministerio" value={ministerioId} />
        <Escolha id="dep-dependente" nome="dependente" rotulo="A pessoa que depende (só é escalada com a outra)" participantes={participantes} />
        <Escolha id="dep-requerida" nome="requerida" rotulo="A pessoa de quem depende (precisa estar escalada)" participantes={participantes} />
        <BotaoEnviar>Cadastrar dependência</BotaoEnviar>
      </form>
    </div>
  );
}
