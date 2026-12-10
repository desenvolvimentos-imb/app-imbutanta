"use client";
// Lista de quem faz parte do ministério (nome e papel). Para quem pode gerir, mostra as ações
// de promover, rebaixar e remover. Esconder as ações NÃO é segurança: o banco barra de qualquer forma.
import { useActionState } from "react";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { Participante } from "@/lib/ministerios/consultas";
import { alterarPapelNoMinisterio, removerParticipante } from "@/app/(app)/ministerios/[id]/actions";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { AcaoWhatsApp } from "@/components/AcaoWhatsApp";

const ROTULO_PAPEL = { lider: "Líder", participante: "Participante" } as const;

/** Telefone formatado e link do WhatsApp por pessoa: só chega a quem decide (o banco entrega apenas a eles). */
export type ContatoDaLista = { telefone: string | null; whatsapp: string | null };

type Props = { ministerioId: string; participantes: Participante[]; podeGerir: boolean; contatos?: Record<string, ContatoDaLista> };

export function ListaParticipantes({ ministerioId, participantes, podeGerir, contatos = {} }: Props) {
  const [estado, acaoPapel] = useActionState<EstadoForm, FormData>(alterarPapelNoMinisterio, {});

  if (participantes.length === 0) {
    return <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Ninguém participa deste ministério ainda.</p>;
  }

  return (
    <>
      <MensagemErro texto={estado.erro} />
      <GradeDeCartoes>
        {participantes.map((p) => {
          const ehLider = p.papel === "lider";
          return (
            <li key={p.perfil_id} className={`${classesCartao("padrao")} flex flex-col gap-3`}>
              <div className="flex items-center justify-between gap-2">
                <p className="break-words text-[17px] font-extrabold">{p.nome}</p>
                {ehLider ? <Etiqueta icone="confirmar">{ROTULO_PAPEL[p.papel]}</Etiqueta> : <Etiqueta className="bg-trilho! text-tinta-suave!">{ROTULO_PAPEL[p.papel]}</Etiqueta>}
              </div>

              {contatos[p.perfil_id]?.telefone && contatos[p.perfil_id]?.whatsapp && (
                <AcaoWhatsApp nome={p.nome} telefone={contatos[p.perfil_id].telefone!} whatsapp={contatos[p.perfil_id].whatsapp!} />
              )}

              {podeGerir && (
                <div className="grid gap-3">
                  <form action={acaoPapel}>
                    <input type="hidden" name="id" value={ministerioId} />
                    <input type="hidden" name="pessoa" value={p.perfil_id} />
                    <input type="hidden" name="papel" value={ehLider ? "participante" : "lider"} />
                    <BotaoEnviar
                      variante="secundario"
                      aria-label={ehLider ? `Rebaixar ${p.nome} a participante` : `Promover ${p.nome} a líder`}
                    >
                      {ehLider ? "Rebaixar" : "Promover"}
                    </BotaoEnviar>
                  </form>
                  <AcaoComConfirmacao
                    rotulo="Remover"
                    rotuloConfirmar="Confirmar remoção"
                    aviso={`${p.nome} deixa de participar deste ministério. A conta dela continua ativa.`}
                    acao={removerParticipante}
                    campos={{ id: ministerioId, pessoa: p.perfil_id }}
                    nomeAcessivel={`Remover ${p.nome}`}
                    nomeAcessivelConfirmar={`Confirmar remoção: ${p.nome}`}
                  />
                </div>
              )}
            </li>
          );
        })}
      </GradeDeCartoes>
    </>
  );
}
