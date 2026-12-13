"use client";
// Exceções de acúmulo (RF-004): pessoa autorizada a exercer DUAS funções no mesmo culto (por
// exemplo, Ministro de Louvor e Guitarra). As funções oferecidas são as em que a pessoa é apta.
import { useActionState, useState } from "react";
import { removerExcecao, salvarExcecao } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { ExcecaoDeApoio, ParticipanteDeApoio } from "@/lib/louvor/dados";

export function EditorExcecoesAcumulo({ ministerioId, excecoes, participantes, funcoes }: {
  ministerioId: string; excecoes: ExcecaoDeApoio[]; participantes: ParticipanteDeApoio[]; funcoes: { id: string; nome: string }[];
}) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarExcecao, {});
  const [pessoaId, setPessoaId] = useState("");
  const nomeDaPessoa = (id: string) => participantes.find((p) => p.id === id)?.nome ?? "";
  const nomeDaFuncao = (id: string) => funcoes.find((f) => f.id === id)?.nome ?? "";
  const aptas = participantes.find((p) => p.id === pessoaId)?.aptidoes ?? [];
  return (
    <div className="flex flex-col gap-4">
      {excecoes.length === 0 ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhuma exceção de acúmulo cadastrada.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {excecoes.map((e) => (
            <li key={e.id} className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
              <p className="text-base text-tinta">
                <strong>{nomeDaPessoa(e.perfil_id)}</strong> pode ser {nomeDaFuncao(e.funcao_a)} e {nomeDaFuncao(e.funcao_b)} no mesmo culto.
              </p>
              <AcaoComConfirmacao rotulo="Remover exceção" rotuloConfirmar="Confirmar remoção"
                alerta="Remover esta exceção? A pessoa voltará a ocupar uma só vaga por culto."
                acao={removerExcecao} campos={{ ministerio: ministerioId, excecao: e.id }}
                nomeAcessivel={`Remover exceção de ${nomeDaPessoa(e.perfil_id)}`}
                nomeAcessivelConfirmar={`Confirmar remoção da exceção de ${nomeDaPessoa(e.perfil_id)}`} />
            </li>
          ))}
        </ul>
      )}
      <form action={acao} className="flex flex-col gap-4 rounded-cartao border border-borda bg-superficie p-4">
        <h3 className="font-titulo text-lg font-extrabold text-tinta">Nova exceção de acúmulo</h3>
        <MensagemErro texto={estado.erro} />
        <MensagemInfo texto={estado.info} />
        <input type="hidden" name="ministerio" value={ministerioId} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="exc-pessoa" className={CLASSES_ROTULO}>Pessoa</label>
          <select id="exc-pessoa" name="pessoa" value={pessoaId} onChange={(e) => setPessoaId(e.target.value)} className={CLASSES_CAMPO}>
            <option value="" disabled>Escolha uma pessoa</option>
            {participantes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        {pessoaId !== "" && aptas.length < 2 && (
          <p className="text-sm text-tinta-suave">Esta pessoa precisa ser apta em pelo menos duas funções. Cadastre as aptidões no painel da pessoa, na Equipe.</p>
        )}
        {["funcao_a", "funcao_b"].map((nome, i) => (
          <div key={nome} className="flex flex-col gap-1.5">
            <label htmlFor={`exc-${nome}`} className={CLASSES_ROTULO}>{i === 0 ? "Primeira função" : "Segunda função"}</label>
            <select id={`exc-${nome}`} name={nome} defaultValue="" className={CLASSES_CAMPO}>
              <option value="" disabled>Escolha uma função</option>
              {aptas.map((a) => <option key={a.funcao_id} value={a.funcao_id}>{a.funcao}</option>)}
            </select>
          </div>
        ))}
        <BotaoEnviar className="sm:w-fit sm:self-start sm:px-8">Cadastrar exceção</BotaoEnviar>
      </form>
    </div>
  );
}
