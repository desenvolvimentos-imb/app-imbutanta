"use client";
// Grupos familiares do ministério (RF-002): nome e integrantes (participantes ativos). Cada pessoa
// fica em no máximo um grupo; o banco recusa e diz em qual grupo ela já está.
import { useActionState } from "react";
import { removerGrupo, salvarGrupo } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { CLASSES_ROTULO } from "@/components/estilos-campo";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { GrupoDeApoio, ParticipanteDeApoio } from "@/lib/louvor/dados";

/** O formulário de um grupo (novo ou existente). `marcados` pré-marca integrantes num grupo novo (027: a pessoa do painel). */
export function FormularioGrupo({ ministerioId, grupo, participantes, rotuloBotao, marcados = [] }: {
  ministerioId: string; grupo: GrupoDeApoio | null; participantes: ParticipanteDeApoio[]; rotuloBotao: string; marcados?: string[];
}) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarGrupo, {});
  const sufixo = grupo?.id ?? "novo";
  return (
    <form action={acao} className="flex flex-col gap-4 pt-1">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="grupo" value={grupo?.id ?? ""} />
      <Campo nome="nome" idCampo={`grupo-nome-${sufixo}`} rotulo="Nome do grupo" obrigatorio={false} maxLength={60}
             defaultValue={estado.valores?.nome ?? grupo?.nome ?? ""} />
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className={`${CLASSES_ROTULO} mb-1.5`}>Integrantes (escolha pelo menos duas pessoas)</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {participantes.map((p) => (
            <Opcao key={p.id} id={`grupo-${sufixo}-${p.id}`} tipo="caixa" name="integrantes" value={p.id}
                   defaultChecked={grupo ? grupo.integrantes.includes(p.id) : marcados.includes(p.id)} rotulo={p.nome} />
          ))}
        </div>
      </fieldset>
      <BotaoEnviar variante={grupo ? "secundario" : "primario"} className="sm:w-fit sm:self-start sm:px-8">{rotuloBotao}</BotaoEnviar>
    </form>
  );
}

/** Linha que abre e fecha (um `<details>`): seta que gira ao abrir, alvo de toque de 48 px. */
const RESUMO = "flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-bold [&::-webkit-details-marker]:hidden";

export function EditorGruposFamiliares({ ministerioId, grupos, participantes }: {
  ministerioId: string; grupos: GrupoDeApoio[]; participantes: ParticipanteDeApoio[];
}) {
  const nomeDe = (id: string) => participantes.find((p) => p.id === id)?.nome ?? "";
  return (
    <div className="flex flex-col gap-4">
      {grupos.length === 0 ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhum grupo familiar cadastrado.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {grupos.map((g) => (
            <li key={g.id} className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
              <h3 className="font-titulo text-lg font-extrabold text-tinta">{g.nome}</h3>
              <p className="text-base text-tinta-suave">{g.integrantes.map(nomeDe).join(", ") || "Nenhum integrante ativo."}</p>
              <details className="group">
                <summary className={`${RESUMO} text-marca`}>
                  <Icone nome="seta" tamanho={20} className="transition-transform group-open:rotate-90" />
                  <span className="underline underline-offset-4">Editar grupo</span>
                </summary>
                <FormularioGrupo ministerioId={ministerioId} grupo={g} participantes={participantes} rotuloBotao="Salvar grupo" />
              </details>
              <AcaoComConfirmacao rotulo="Remover grupo" rotuloConfirmar="Confirmar remoção"
                alerta={`Remover o grupo “${g.nome}”? As pessoas continuam no ministério.`}
                acao={removerGrupo} campos={{ ministerio: ministerioId, grupo: g.id }}
                nomeAcessivel={`Remover o grupo ${g.nome}`} nomeAcessivelConfirmar={`Confirmar remoção do grupo ${g.nome}`} />
            </li>
          ))}
        </ul>
      )}
      <details className="group rounded-cartao border border-borda bg-superficie px-4 pb-4">
        <summary className={`${RESUMO} font-titulo text-lg font-extrabold text-tinta`}>
          <Icone nome="mais" tamanho={20} className="text-marca transition-transform group-open:rotate-45" />
          <span>Novo grupo familiar</span>
        </summary>
        <FormularioGrupo ministerioId={ministerioId} grupo={null} participantes={participantes} rotuloBotao="Criar grupo" />
      </details>
    </div>
  );
}
