"use client";
// Formulário de PUBLICAÇÃO (006): nota opcional (até 300, com contador), aviso de "sem alterações" e aviso de
// "a base mudou" com as diferenças. O envio é feito à mão: depois de uma ação o React 19 limpa o formulário,
// e a nota digitada se perderia. O servidor revalida tudo antes de publicar.
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { publicarEdicao } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoPublicar } from "@/lib/louvor/estado";
import { Icone } from "@/components/base/Icone";
import { AcoesDoFormulario } from "@/components/padroes/FormularioEmSecoes";
import { BotaoEnviar } from "./Botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "./estilos-campo";
import { ListaDiferencas } from "./ListaDiferencas";
import { ListaErrosRegras } from "./ListaErrosRegras";
import { MensagemErro } from "./MensagemErro";

export function PublicarRegras({ ministerioId, numeroDaVigente }: { ministerioId: string; numeroDaVigente: number }) {
  const [estado, acao] = useActionState<EstadoPublicar, FormData>(publicarEdicao, {});
  const [publicando, iniciar] = useTransition();
  const [nota, setNota] = useState("");

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    iniciar(() => acao(new FormData(evento.currentTarget, (evento.nativeEvent as SubmitEvent).submitter)));
  };

  const FAIXA = "flex flex-col gap-3 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base text-atencao-texto";
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <MensagemErro texto={estado.erro} />
      <ListaErrosRegras erros={estado.erros ?? []} titulo="A versão tem erros e não pode ser publicada:" />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nota" className={CLASSES_ROTULO}>Nota da publicação (opcional)</label>
        <textarea id="nota" name="nota" rows={3} maxLength={300} value={nota} onChange={(e) => setNota(e.target.value)}
                  className={`${CLASSES_CAMPO} py-3`}
                  aria-describedby="nota-contador" />
        <p id="nota-contador" className={CLASSES_DICA}>Descreva a mudança em poucas palavras. {nota.length} de 300 caracteres.</p>
      </div>

      {estado.semAlteracoes && (
        <div role="alert" className={FAIXA}>
          <p className="flex items-start gap-2.5"><Icone nome="alerta" tamanho={22} className="mt-px" /><span>A versão em edição é igual à vigente: não há alterações. Publicar criaria uma nova versão sem nenhuma mudança.</span></p>
          <BotaoEnviar variante="secundario" name="confirmarSemAlteracoes" value="1" disabled={publicando} className="sm:w-fit sm:self-start sm:px-8">Publicar mesmo sem alterações</BotaoEnviar>
        </div>
      )}

      {estado.baseMudou && (
        <div role="alert" className={FAIXA}>
          <p className="flex items-start gap-2.5 font-bold"><Icone nome="alerta" tamanho={22} className="mt-px" /><span>A base mudou</span></p>
          <p>
            Outra pessoa publicou a versão {estado.baseMudou.vigenteNumero} depois que você começou a editar a partir da versão{" "}
            {estado.baseMudou.baseNumero ?? numeroDaVigente}. Veja o que a sua versão tem de diferente da vigente atual e confirme se quer
            publicá-la mesmo assim: o app não mistura as duas.
          </p>
          <ListaDiferencas diferencas={estado.baseMudou.diferencas} />
          <BotaoEnviar variante="perigo" name="confirmarBase" value="1" disabled={publicando} className="sm:w-fit sm:self-start sm:px-8">Publicar mesmo assim</BotaoEnviar>
        </div>
      )}

      <AcoesDoFormulario>
        <BotaoEnviar tamanho="formulario" disabled={publicando}>{publicando ? "Publicando..." : "Publicar"}</BotaoEnviar>
      </AcoesDoFormulario>
    </form>
  );
}
