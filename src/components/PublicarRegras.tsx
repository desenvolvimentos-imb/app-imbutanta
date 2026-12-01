"use client";
// Formulário de PUBLICAÇÃO (006): nota opcional (até 300, com contador), aviso de "sem alterações" e aviso de
// "a base mudou" com as diferenças. O envio é feito à mão: depois de uma ação o React 19 limpa o formulário,
// e a nota digitada se perderia. O servidor revalida tudo antes de publicar.
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { publicarEdicao } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoPublicar } from "@/lib/louvor/estado";
import { BotaoEnviar } from "./Botao";
import { ListaDiferencas } from "./ListaDiferencas";
import { ListaErrosRegras } from "./ListaErrosRegras";

export function PublicarRegras({ ministerioId, numeroDaVigente }: { ministerioId: string; numeroDaVigente: number }) {
  const [estado, acao] = useActionState<EstadoPublicar, FormData>(publicarEdicao, {});
  const [publicando, iniciar] = useTransition();
  const [nota, setNota] = useState("");

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    iniciar(() => acao(new FormData(evento.currentTarget, (evento.nativeEvent as SubmitEvent).submitter)));
  };

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="ministerio" value={ministerioId} />
      {estado.erro && <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">{estado.erro}</p>}
      <ListaErrosRegras erros={estado.erros ?? []} titulo="A versão tem erros e não pode ser publicada:" />

      <div className="flex flex-col gap-1">
        <label htmlFor="nota" className="text-base font-medium">Nota da publicação (opcional)</label>
        <textarea id="nota" name="nota" rows={3} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)}
                  className="rounded-lg border border-slate-500 bg-white p-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
                  aria-describedby="nota-contador" />
        <p id="nota-contador" className="text-sm text-slate-700">Descreva a mudança em poucas palavras. {nota.length} de 300 caracteres.</p>
      </div>

      {estado.semAlteracoes && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950">
          <p><span aria-hidden="true">⚠ </span>A versão em edição é igual à vigente: não há alterações. Publicar criaria uma nova versão sem nenhuma mudança.</p>
          <BotaoEnviar variante="secundario" name="confirmarSemAlteracoes" value="1" disabled={publicando}>Publicar mesmo sem alterações</BotaoEnviar>
        </div>
      )}

      {estado.baseMudou && (
        <div role="alert" className="flex flex-col gap-3 rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950">
          <p className="font-semibold"><span aria-hidden="true">⚠ </span>A base mudou</p>
          <p>
            Outra pessoa publicou a versão {estado.baseMudou.vigenteNumero} depois que você começou a editar a partir da versão{" "}
            {estado.baseMudou.baseNumero ?? numeroDaVigente}. Veja o que a sua versão tem de diferente da vigente atual e confirme se quer
            publicá-la mesmo assim: o app não mistura as duas.
          </p>
          <ListaDiferencas diferencas={estado.baseMudou.diferencas} />
          <BotaoEnviar variante="perigo" name="confirmarBase" value="1" disabled={publicando}>Publicar mesmo assim</BotaoEnviar>
        </div>
      )}

      <BotaoEnviar disabled={publicando}>{publicando ? "Publicando..." : "Publicar"}</BotaoEnviar>
    </form>
  );
}
