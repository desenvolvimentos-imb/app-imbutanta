"use client";
// Os cadastros do Louvor DE UMA PESSOA, dentro do painel da Equipe (027): grupo familiar, dependências e exceções de acúmulo. São os
// mesmos formulários e ações de antes (`louvor/acoes.ts`); só mudou onde aparecem. O banco continua decidindo (grupo único por pessoa,
// dependência mútua recusada, função em que a pessoa é apta).
import { useActionState } from "react";
import { removerDependencia, removerExcecao, salvarDependencia, salvarExcecao } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { FormularioGrupo } from "@/components/EditorGruposFamiliares";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { DadosApoio, ParticipanteDeApoio } from "@/lib/louvor/dados";

type Props = { ministerioId: string; pessoaId: string; apoio: DadosApoio };

const SEM_ITEM = "text-base text-tinta-suave";

export function GrupoDaPessoa({ ministerioId, pessoaId, apoio }: Props) {
  const grupo = apoio.grupos.find((g) => g.integrantes.includes(pessoaId)) ?? null;
  const nomeDe = (id: string) => apoio.participantes.find((p) => p.id === id)?.nome ?? "";
  return (
    <div className="flex flex-col gap-3">
      {grupo ? (
        <p className="text-base">
          <strong>{grupo.nome}</strong>: {grupo.integrantes.map(nomeDe).join(", ")}
        </p>
      ) : (
        <p className={SEM_ITEM}>Esta pessoa não está em nenhum grupo familiar.</p>
      )}
      <FormularioGrupo
        ministerioId={ministerioId}
        grupo={grupo}
        participantes={apoio.participantes}
        rotuloBotao={grupo ? "Salvar grupo" : "Criar grupo com esta pessoa"}
        marcados={[pessoaId]}
      />
    </div>
  );
}

export function DependenciasDaPessoa({ ministerioId, pessoaId, apoio }: Props) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarDependencia, {});
  const nomeDe = (id: string) => apoio.participantes.find((p) => p.id === id)?.nome ?? "";
  const dela = apoio.dependencias.filter((d) => d.dependente_id === pessoaId || d.requerida_id === pessoaId);
  const outras: ParticipanteDeApoio[] = apoio.participantes.filter((p) => p.id !== pessoaId);
  return (
    <div className="flex flex-col gap-3">
      {dela.length === 0 ? (
        <p className={SEM_ITEM}>Nenhuma dependência cadastrada.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {dela.map((d) => (
            <li key={`${d.dependente_id}-${d.requerida_id}`} className="flex flex-col gap-2">
              <p className="text-base">
                <strong>{nomeDe(d.dependente_id)}</strong> só é escalada(o) com <strong>{nomeDe(d.requerida_id)}</strong>.
              </p>
              <AcaoComConfirmacao
                rotulo="Remover dependência"
                rotuloConfirmar="Confirmar remoção"
                alerta="Remover esta dependência? A pessoa poderá ser escalada sem a outra."
                acao={removerDependencia}
                campos={{ ministerio: ministerioId, dependente: d.dependente_id, requerida: d.requerida_id }}
                nomeAcessivel={`Remover a dependência de ${nomeDe(d.dependente_id)}`}
                nomeAcessivelConfirmar={`Confirmar remoção da dependência de ${nomeDe(d.dependente_id)}`}
              />
            </li>
          ))}
        </ul>
      )}
      <form action={acao} className="flex flex-col gap-3">
        <MensagemErro texto={estado.erro} />
        <MensagemInfo texto={estado.info} />
        <input type="hidden" name="ministerio" value={ministerioId} />
        <input type="hidden" name="dependente" value={pessoaId} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`dep-requerida-${pessoaId}`} className={CLASSES_ROTULO}>Só é escalada(o) quando esta pessoa também estiver escalada</label>
          <select id={`dep-requerida-${pessoaId}`} name="requerida" defaultValue="" className={CLASSES_CAMPO}>
            <option value="" disabled>Escolha uma pessoa</option>
            {outras.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <BotaoEnviar variante="secundario">Cadastrar dependência</BotaoEnviar>
      </form>
    </div>
  );
}

export function ExcecoesDaPessoa({ ministerioId, pessoaId, apoio }: Props) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarExcecao, {});
  const nomeDaFuncao = (id: string) => apoio.funcoes.find((f) => f.id === id)?.nome ?? "";
  const dela = apoio.excecoes.filter((e) => e.perfil_id === pessoaId);
  const aptas = apoio.participantes.find((p) => p.id === pessoaId)?.aptidoes ?? [];
  return (
    <div className="flex flex-col gap-3">
      {dela.length === 0 ? (
        <p className={SEM_ITEM}>Nenhuma exceção de acúmulo cadastrada.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {dela.map((e) => (
            <li key={e.id} className="flex flex-col gap-2">
              <p className="text-base">Pode ser {nomeDaFuncao(e.funcao_a)} e {nomeDaFuncao(e.funcao_b)} no mesmo culto.</p>
              <AcaoComConfirmacao
                rotulo="Remover exceção"
                rotuloConfirmar="Confirmar remoção"
                alerta="Remover esta exceção? A pessoa voltará a ocupar uma só vaga por culto."
                acao={removerExcecao}
                campos={{ ministerio: ministerioId, excecao: e.id }}
                nomeAcessivel={`Remover exceção: ${nomeDaFuncao(e.funcao_a)} e ${nomeDaFuncao(e.funcao_b)}`}
                nomeAcessivelConfirmar={`Confirmar remoção da exceção ${nomeDaFuncao(e.funcao_a)} e ${nomeDaFuncao(e.funcao_b)}`}
              />
            </li>
          ))}
        </ul>
      )}
      {aptas.length < 2 ? (
        <p className={SEM_ITEM}>Para cadastrar uma exceção, a pessoa precisa ser apta em pelo menos duas funções (veja Aptidões acima).</p>
      ) : (
        <form action={acao} className="flex flex-col gap-3">
          <MensagemErro texto={estado.erro} />
          <MensagemInfo texto={estado.info} />
          <input type="hidden" name="ministerio" value={ministerioId} />
          <input type="hidden" name="pessoa" value={pessoaId} />
          {["funcao_a", "funcao_b"].map((nome, i) => (
            <div key={nome} className="flex flex-col gap-1.5">
              <label htmlFor={`exc-${nome}-${pessoaId}`} className={CLASSES_ROTULO}>{i === 0 ? "Primeira função" : "Segunda função"}</label>
              <select id={`exc-${nome}-${pessoaId}`} name={nome} defaultValue="" className={CLASSES_CAMPO}>
                <option value="" disabled>Escolha uma função</option>
                {aptas.map((a) => <option key={a.funcao_id} value={a.funcao_id}>{a.funcao}</option>)}
              </select>
            </div>
          ))}
          <BotaoEnviar variante="secundario">Cadastrar exceção</BotaoEnviar>
        </form>
      )}
    </div>
  );
}
