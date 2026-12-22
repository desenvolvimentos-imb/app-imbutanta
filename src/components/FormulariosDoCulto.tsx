"use client";
// Formulários de quem organiza o culto (031): observações, equipe que não serve e configuração dos cultos.
import { useActionState } from "react";
import { configurarCultos, marcarEquipe, salvarObservacoes } from "@/app/(app)/cultos/acoes";
import { Opcao } from "@/components/base/Opcao";
import { BotaoEnviar } from "@/components/Botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { MAX_OBSERVACOES_CULTO, type EquipeConfigurada } from "@/lib/cultos/tipos";

export function FormularioObservacoes({ culto, inicial }: { culto: string; inicial: string }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(salvarObservacoes, {});
  const valor = estado.valores?.observacoes ?? inicial;
  return (
    <form action={executar} className="flex flex-col gap-3" key={`${valor}-${estado.info ?? ""}`}>
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="culto" value={culto} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="observacoes" className={CLASSES_ROTULO}>Escrever observações</label>
        <textarea id="observacoes" name="observacoes" rows={4} maxLength={MAX_OBSERVACOES_CULTO} defaultValue={valor}
                  aria-describedby="observacoes-dica" className={`${CLASSES_CAMPO} py-3`} />
        <p id="observacoes-dica" className={CLASSES_DICA}>
          Só quem pode ver esta página lê. Não registre dados pessoais sensíveis (saúde, família, situação de alguém), principalmente de crianças.
        </p>
      </div>
      <BotaoEnviar variante="secundario" className="lg:w-auto lg:self-start lg:px-8">Salvar observações</BotaoEnviar>
    </form>
  );
}

export function BotaoDaEquipe({ culto, ministerio, nome, serve }: { culto: string; ministerio: string; nome: string; serve: boolean }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(marcarEquipe, {});
  return (
    <form action={executar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <input type="hidden" name="culto" value={culto} />
      <input type="hidden" name="ministerio" value={ministerio} />
      <input type="hidden" name="serve" value={serve ? "1" : "0"} />
      <BotaoEnviar variante="secundario" textoEnviando="Salvando..." aria-label={serve ? `${nome} volta a servir neste culto` : `${nome} não serve neste culto`}>
        {serve ? "Volta a servir" : "Não serve neste culto"}
      </BotaoEnviar>
    </form>
  );
}

export function FormularioConfiguracaoCultos({ ministerios }: { ministerios: EquipeConfigurada[] }) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(configurarCultos, {});
  const atual = ministerios.find((m) => m.organiza)?.id ?? "";
  const chave = ministerios.map((m) => `${m.id}${m.serve ? 1 : 0}${m.organiza ? 1 : 0}`).join();
  return (
    <form action={executar} className="flex flex-col gap-5" key={chave}>
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-bold text-tinta">Ministérios que servem nos cultos</legend>
        {ministerios.map((m) => (
          <Opcao key={m.id} tipo="caixa" name="equipe" value={m.id} defaultChecked={m.serve} rotulo={m.nome} />
        ))}
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="responsavel" className={CLASSES_ROTULO}>Ministério responsável pelo culto</label>
        <select id="responsavel" name="responsavel" defaultValue={atual} aria-describedby="responsavel-dica" className={CLASSES_CAMPO}>
          <option value="">Nenhum (só os administradores organizam)</option>
          {ministerios.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
        </select>
        <p id="responsavel-dica" className={CLASSES_DICA}>
          Quem participa dele organiza os cultos junto com os administradores: escreve observações, marca equipes que não servem e vê as pendências.
        </p>
      </div>
      <BotaoEnviar className="lg:w-auto lg:self-start lg:px-8">Salvar configuração</BotaoEnviar>
    </form>
  );
}
