"use client";
// Sexo dos participantes do Louvor (RF-001): usado só na composição vocal. Um único formulário para
// todos (o Louvor tem dezenas de pessoas), com um "Salvar" no fim. Visível apenas a líderes e
// administradores (o banco decide; esta tela só aparece para eles).
import { useActionState } from "react";
import { salvarSexos } from "@/app/(app)/ministerios/[id]/louvor/acoes";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { ParticipanteDeApoio } from "@/lib/louvor/dados";

export function EditorSexo({ ministerioId, participantes }: { ministerioId: string; participantes: ParticipanteDeApoio[] }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarSexos, {});
  if (participantes.length === 0) {
    return <p className="rounded-lg bg-slate-100 p-4 text-lg">Ninguém participa deste ministério ainda.</p>;
  }
  return (
    // `key` recria os campos com o que ficou salvo depois de cada envio (o React limpa o formulário).
    <form action={acao} key={participantes.map((p) => `${p.id}:${p.sexo ?? ""}`).join("|")} className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      <ul className="flex flex-col gap-3">
        {participantes.map((p) => {
          const id = `sexo-${p.id}`;
          return (
            <li key={p.id} className="flex flex-col gap-1 rounded-lg border border-slate-400 p-3">
              <input type="hidden" name="pessoas" value={p.id} />
              <input type="hidden" name={`original-${p.id}`} value={p.sexo ?? ""} />
              <label htmlFor={id} className="text-base font-medium">{p.nome}</label>
              <select id={id} name={`sexo-${p.id}`} defaultValue={p.sexo ?? ""}
                      className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base">
                <option value="">Não informado</option>
                <option value="feminino">Feminino</option>
                <option value="masculino">Masculino</option>
              </select>
            </li>
          );
        })}
      </ul>
      <BotaoEnviar>Salvar sexos</BotaoEnviar>
    </form>
  );
}
