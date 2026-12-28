"use client";
// Painel da pessoa (027): TUDO o que quem gere faz sobre uma pessoa do ministério, num só lugar. Abre na folha de ações da Equipe.
// Cada seção é o que antes vivia numa tela própria (aptidões, papel e remoção, grupo familiar, dependências, exceções de acúmulo).
// As ações são as mesmas de sempre e o banco confere de novo: esconder uma seção nunca é segurança.
import { useActionState, type ReactNode } from "react";
import { alterarPapelNoMinisterio, removerParticipante } from "@/app/(app)/ministerios/[id]/actions";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { AcaoWhatsApp } from "@/components/AcaoWhatsApp";
import { BotaoEnviar } from "@/components/Botao";
import { DependenciasDaPessoa, ExcecoesDaPessoa, GrupoDaPessoa } from "@/components/CadastrosDaPessoa";
import { FormularioDeAptidoes } from "@/components/EditorAptidoes";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { SeloSexoInformado } from "@/components/SeloSexoInformado";
import { Icone } from "@/components/base/Icone";
import type { AptidaoDaPessoa, FuncaoMinisterio } from "@/lib/escalas/consultas";
import type { DadosApoio } from "@/lib/louvor/dados";
import type { Participante } from "@/lib/ministerios/consultas";
import type { ContatoDaEquipe, SecaoDoPainel } from "@/lib/ministerios/organizacao";

type Props = {
  ministerioId: string;
  pessoa: Participante;
  secoes: SecaoDoPainel[];
  funcoes: FuncaoMinisterio[];
  aptidoes: AptidaoDaPessoa[];
  contato?: ContatoDaEquipe;
  /** Só em ministério com geração. */
  apoio: DadosApoio | null;
};

const RESUMO = "flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-extrabold text-tinta [&::-webkit-details-marker]:hidden";

function Secao({ titulo, aberta = false, children }: { titulo: string; aberta?: boolean; children: ReactNode }) {
  return (
    // `name` agrupa as seções: abrir uma fecha a que estava aberta (sanfona nativa, sem JavaScript).
    <details name="painel-da-pessoa" open={aberta} className="group border-t border-linha-suave first:border-t-0">
      <summary className={RESUMO}>
        <Icone nome="seta" tamanho={20} className="transition-transform group-open:rotate-90" />
        <span>{titulo}</span>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

export function PainelDaPessoa({ ministerioId, pessoa, secoes, funcoes, aptidoes, contato, apoio }: Props) {
  const [estado, acaoPapel] = useActionState<EstadoForm, FormData>(alterarPapelNoMinisterio, {});
  const tem = (s: SecaoDoPainel) => secoes.includes(s);
  const ehLider = pessoa.papel === "lider";
  const doApoio = apoio && tem("grupo") ? apoio : null;
  const informado = apoio?.participantes.find((p) => p.id === pessoa.perfil_id)?.sexo != null;

  return (
    <div className="flex flex-col">
      <MensagemErro texto={estado.erro} />
      {doApoio && (
        <p className="pb-2">
          <SeloSexoInformado informado={informado} />
        </p>
      )}
      {tem("aptidoes") && (
        <Secao titulo="Aptidões" aberta>
          <FormularioDeAptidoes ministerioId={ministerioId} pessoa={pessoa} funcoes={funcoes} aptidoes={aptidoes} temGeracao={doApoio !== null} />
        </Secao>
      )}
      {tem("papel") && (
        <Secao titulo="Papel e contato">
          <div className="flex flex-col gap-3">
            {contato?.telefone && contato?.whatsapp && <AcaoWhatsApp nome={pessoa.nome} telefone={contato.telefone} whatsapp={contato.whatsapp} />}
            <form action={acaoPapel}>
              <input type="hidden" name="id" value={ministerioId} />
              <input type="hidden" name="pessoa" value={pessoa.perfil_id} />
              <input type="hidden" name="papel" value={ehLider ? "participante" : "lider"} />
              <BotaoEnviar variante="secundario" aria-label={ehLider ? `Rebaixar ${pessoa.nome} a participante` : `Promover ${pessoa.nome} a líder`}>
                {ehLider ? "Rebaixar" : "Promover"}
              </BotaoEnviar>
            </form>
          </div>
        </Secao>
      )}
      {doApoio && (
        <>
          <Secao titulo="Grupo familiar"><GrupoDaPessoa ministerioId={ministerioId} pessoaId={pessoa.perfil_id} apoio={doApoio} /></Secao>
          <Secao titulo="Dependências"><DependenciasDaPessoa ministerioId={ministerioId} pessoaId={pessoa.perfil_id} apoio={doApoio} /></Secao>
          <Secao titulo="Exceções de acúmulo"><ExcecoesDaPessoa ministerioId={ministerioId} pessoaId={pessoa.perfil_id} apoio={doApoio} /></Secao>
        </>
      )}
      {tem("remover") && (
        <Secao titulo="Remover do ministério">
          <AcaoComConfirmacao
            rotulo="Remover"
            rotuloConfirmar="Confirmar remoção"
            alerta="A pessoa deixa de participar deste ministério. A conta dela continua ativa."
            acao={removerParticipante}
            campos={{ id: ministerioId, pessoa: pessoa.perfil_id }}
            nomeAcessivel={`Remover ${pessoa.nome}`}
            nomeAcessivelConfirmar={`Confirmar remoção: ${pessoa.nome}`}
          />
        </Secao>
      )}
    </div>
  );
}
