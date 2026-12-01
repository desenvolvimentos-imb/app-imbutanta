"use client";
// Grupos familiares do ministério (RF-002): nome e integrantes (participantes ativos). Cada pessoa
// fica em no máximo um grupo; o banco recusa e diz em qual grupo ela já está.
import { useActionState } from "react";
import { removerGrupo, salvarGrupo } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { GrupoDeApoio, ParticipanteDeApoio } from "@/lib/louvor/dados";

function FormularioGrupo({ ministerioId, grupo, participantes, rotuloBotao }: {
  ministerioId: string; grupo: GrupoDeApoio | null; participantes: ParticipanteDeApoio[]; rotuloBotao: string;
}) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarGrupo, {});
  const sufixo = grupo?.id ?? "novo";
  return (
    <form action={acao} className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="grupo" value={grupo?.id ?? ""} />
      <div className="flex flex-col gap-1">
        <label htmlFor={`grupo-nome-${sufixo}`} className="text-base font-medium">Nome do grupo</label>
        <input id={`grupo-nome-${sufixo}`} name="nome" defaultValue={estado.valores?.nome ?? grupo?.nome ?? ""} maxLength={60}
               className="min-h-12 rounded-lg border border-slate-500 px-3 text-base" />
      </div>
      <fieldset className="min-w-0 flex flex-col gap-1">
        <legend className="text-base font-medium">Integrantes (escolha pelo menos duas pessoas)</legend>
        {participantes.map((p) => {
          const id = `grupo-${sufixo}-${p.id}`;
          return (
            <label key={p.id} htmlFor={id} className="flex min-h-12 items-center gap-3 text-base">
              <input id={id} type="checkbox" name="integrantes" value={p.id} defaultChecked={grupo?.integrantes.includes(p.id) ?? false}
                     className="h-6 w-6" />
              {p.nome}
            </label>
          );
        })}
      </fieldset>
      <BotaoEnviar variante={grupo ? "secundario" : "primario"}>{rotuloBotao}</BotaoEnviar>
    </form>
  );
}

export function EditorGruposFamiliares({ ministerioId, grupos, participantes }: {
  ministerioId: string; grupos: GrupoDeApoio[]; participantes: ParticipanteDeApoio[];
}) {
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? "";
  return (
    <div className="flex flex-col gap-4">
      {grupos.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg">Nenhum grupo familiar cadastrado.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {grupos.map((g) => (
            <li key={g.id} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
              <h3 className="text-lg font-semibold">{g.nome}</h3>
              <p className="text-base text-slate-800">{g.integrantes.map(nomeDe).join(", ") || "Nenhum integrante ativo."}</p>
              <details>
                <summary className="min-h-12 cursor-pointer py-3 text-base font-medium text-blue-900 underline">Editar grupo</summary>
                <FormularioGrupo ministerioId={ministerioId} grupo={g} participantes={participantes} rotuloBotao="Salvar grupo" />
              </details>
              <AcaoComConfirmacao rotulo="Remover grupo" rotuloConfirmar="Confirmar remoção"
                aviso={`Remover o grupo “${g.nome}”? As pessoas continuam no ministério.`}
                acao={removerGrupo} campos={{ ministerio: ministerioId, grupo: g.id }}
                nomeAcessivel={`Remover o grupo ${g.nome}`} nomeAcessivelConfirmar={`Confirmar remoção do grupo ${g.nome}`} />
            </li>
          ))}
        </ul>
      )}
      <details className="rounded-lg border border-slate-400 p-4">
        <summary className="min-h-12 cursor-pointer py-3 text-lg font-semibold">Novo grupo familiar</summary>
        <FormularioGrupo ministerioId={ministerioId} grupo={null} participantes={participantes} rotuloBotao="Criar grupo" />
      </details>
    </div>
  );
}
