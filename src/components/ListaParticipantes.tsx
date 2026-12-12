"use client";
// Lista de quem faz parte do ministério (nome e papel), em tabela (tela larga) ou linhas compactas com "Ações" (022). Para quem
// pode gerir, as ações são as de sempre: promover, rebaixar, remover e abrir o WhatsApp. Esconder as ações NÃO é segurança: o banco
// barra de qualquer forma.
import { useActionState, useMemo } from "react";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { AcaoWhatsApp } from "@/components/AcaoWhatsApp";
import { BotaoEnviar } from "@/components/Botao";
import { EtiquetaDePapel, ListaDePessoas, type ColunaDePessoa } from "@/components/padroes/ListaDePessoas";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { Participante } from "@/lib/ministerios/consultas";
import { alterarPapelNoMinisterio, removerParticipante } from "@/app/(app)/ministerios/[id]/actions";

/** Telefone formatado e link do WhatsApp por pessoa: só chega a quem decide (o banco entrega apenas a eles). */
export type ContatoDaLista = { telefone: string | null; whatsapp: string | null };

type Props = { ministerioId: string; participantes: Participante[]; podeGerir: boolean; contatos?: Record<string, ContatoDaLista> };

// A lista usa `id`; o banco devolve `perfil_id`.
type Linha = Participante & { id: string };

export function ListaParticipantes({ ministerioId, participantes, podeGerir, contatos = {} }: Props) {
  const [estado, acaoPapel] = useActionState<EstadoForm, FormData>(alterarPapelNoMinisterio, {});

  // Mesma lista enquanto o servidor não mandar outra: a folha de ações só fecha quando a lista de fato muda.
  const linhas = useMemo(() => participantes.map((p) => ({ ...p, id: p.perfil_id })), [participantes]);

  if (participantes.length === 0) {
    return <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Ninguém participa deste ministério ainda.</p>;
  }

  const temContato = Object.values(contatos).some((c) => c?.telefone && c?.whatsapp);
  const colunas: ColunaDePessoa<Linha>[] = temContato
    ? [{ titulo: "Contato", celula: (p) => contatos[p.perfil_id]?.telefone ?? "" }]
    : [];

  return (
    <>
      <ListaDePessoas<Linha>
        rotulo="Participantes"
        rotuloDaBusca="Buscar nos participantes"
        pessoas={linhas}
        papel={(p) => <EtiquetaDePapel lider={p.papel === "lider"} />}
        colunas={colunas}
        filtros={[{ id: "lideres", rotulo: "Líderes", criterio: (p) => p.papel === "lider" }]}
        vazio="Ninguém participa deste ministério ainda."
        erro={estado.erro}
        acoes={
          podeGerir
            ? (p, { emFolha }) => {
                const ehLider = p.papel === "lider";
                const c = contatos[p.perfil_id];
                return (
                  <>
                    {c?.telefone && c?.whatsapp && <AcaoWhatsApp nome={p.nome} telefone={c.telefone} whatsapp={c.whatsapp} apenasLink={!emFolha} />}
                    <form action={acaoPapel}>
                      <input type="hidden" name="id" value={ministerioId} />
                      <input type="hidden" name="pessoa" value={p.perfil_id} />
                      <input type="hidden" name="papel" value={ehLider ? "participante" : "lider"} />
                      <BotaoEnviar variante="secundario" aria-label={ehLider ? `Rebaixar ${p.nome} a participante` : `Promover ${p.nome} a líder`}>
                        {ehLider ? "Rebaixar" : "Promover"}
                      </BotaoEnviar>
                    </form>
                    <AcaoComConfirmacao
                      rotulo="Remover"
                      rotuloConfirmar="Confirmar remoção"
                      alerta={`${p.nome} deixa de participar deste ministério. A conta dela continua ativa.`}
                      acao={removerParticipante}
                      campos={{ id: ministerioId, pessoa: p.perfil_id }}
                      nomeAcessivel={`Remover ${p.nome}`}
                      nomeAcessivelConfirmar={`Confirmar remoção: ${p.nome}`}
                    />
                  </>
                );
              }
            : undefined
        }
      />
    </>
  );
}
