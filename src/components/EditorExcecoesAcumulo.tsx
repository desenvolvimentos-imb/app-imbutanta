"use client";
// Exceções de acúmulo (RF-004): pessoa autorizada a exercer DUAS funções no mesmo culto (por
// exemplo, Ministro de Louvor e Guitarra). As funções oferecidas são as em que a pessoa é apta.
import { useActionState, useState } from "react";
import { removerExcecao, salvarExcecao } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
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
  const estilo = "min-h-12 w-full min-w-0 rounded-lg border border-slate-500 bg-white px-3 text-base";
  return (
    <div className="flex flex-col gap-4">
      {excecoes.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg">Nenhuma exceção de acúmulo cadastrada.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {excecoes.map((e) => (
            <li key={e.id} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
              <p className="text-base">
                <strong>{nomeDaPessoa(e.perfil_id)}</strong> pode ser {nomeDaFuncao(e.funcao_a)} e {nomeDaFuncao(e.funcao_b)} no mesmo culto.
              </p>
              <AcaoComConfirmacao rotulo="Remover exceção" rotuloConfirmar="Confirmar remoção"
                aviso="Remover esta exceção? A pessoa voltará a ocupar uma só vaga por culto."
                acao={removerExcecao} campos={{ ministerio: ministerioId, excecao: e.id }}
                nomeAcessivel={`Remover a exceção de ${nomeDaPessoa(e.perfil_id)}`}
                nomeAcessivelConfirmar={`Confirmar remoção da exceção de ${nomeDaPessoa(e.perfil_id)}`} />
            </li>
          ))}
        </ul>
      )}
      <form action={acao} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
        <h3 className="text-lg font-semibold">Nova exceção de acúmulo</h3>
        <MensagemErro texto={estado.erro} />
        <MensagemInfo texto={estado.info} />
        <input type="hidden" name="ministerio" value={ministerioId} />
        <div className="flex flex-col gap-1">
          <label htmlFor="exc-pessoa" className="text-base font-medium">Pessoa</label>
          <select id="exc-pessoa" name="pessoa" value={pessoaId} onChange={(e) => setPessoaId(e.target.value)} className={estilo}>
            <option value="" disabled>Escolha uma pessoa</option>
            {participantes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        {pessoaId !== "" && aptas.length < 2 && (
          <p className="text-base text-slate-800">Esta pessoa precisa ser apta em pelo menos duas funções. Cadastre as aptidões na tela de funções.</p>
        )}
        {["funcao_a", "funcao_b"].map((nome, i) => (
          <div key={nome} className="flex flex-col gap-1">
            <label htmlFor={`exc-${nome}`} className="text-base font-medium">{i === 0 ? "Primeira função" : "Segunda função"}</label>
            <select id={`exc-${nome}`} name={nome} defaultValue="" className={estilo}>
              <option value="" disabled>Escolha uma função</option>
              {aptas.map((a) => <option key={a.funcao_id} value={a.funcao_id}>{a.funcao}</option>)}
            </select>
          </div>
        ))}
        <BotaoEnviar>Cadastrar exceção</BotaoEnviar>
      </form>
    </div>
  );
}
