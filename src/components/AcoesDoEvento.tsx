"use client";
// Ações de quem gerencia um evento, no detalhe (024): Editar, Cancelar (ou desfazer o cancelamento) e Excluir, sempre com confirmação. Em evento que se
// repete, cancelar pergunta "Só esta ocorrência" ou "Todas". Excluir apaga também reações e respostas (o texto avisa).
import Link from "next/link";
import { useActionState, useState } from "react";
import { cancelarOcorrencias, excluirEvento } from "@/app/(app)/agenda/acoes";
import { Icone } from "@/components/base/Icone";
import { Opcao } from "@/components/base/Opcao";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoEnviar } from "@/components/Botao";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoEvento } from "@/lib/agenda/estado";
import type { Ocorrencia } from "@/lib/agenda/tipos";

export function AcoesDoEvento({ o, escalas = 0 }: { o: Ocorrencia; escalas?: number }) {
  const repete = o.repeticao !== "nao_repete";
  const [confirmando, setConfirmando] = useState(false);
  const [escopo, setEscopo] = useState<"esta" | "todas">("esta");
  const [estado, executar] = useActionState<EstadoEvento, FormData>(cancelarOcorrencias, {});
  const desfazer = o.cancelada;

  return (
    <div className="flex flex-col gap-3" data-testid="acoes-do-evento">
      <h2 className="font-titulo text-lg font-extrabold text-tinta">Gerenciar este evento</h2>
      <Link href={`/agenda/gerenciar/${o.evento_id}?ocorrencia=${o.ocorrencia_id}`} className={classesBotao("secundario")}>
        Editar
      </Link>
      {!confirmando ? (
        <>
          <MensagemErro texto={estado.erro} />
          <button type="button" onClick={() => setConfirmando(true)} className={classesBotao("secundario")}>
            {desfazer ? "Desfazer cancelamento" : "Cancelar evento"}
          </button>
        </>
      ) : (
        <form action={executar} className="flex flex-col gap-3 rounded-cartao border-2 border-atencao-texto bg-atencao-fundo p-4">
          <p className="flex items-start gap-2.5 text-base text-atencao-texto">
            <Icone nome="alerta" tamanho={22} className="mt-px" />
            <span>
              {desfazer
                ? "O evento volta a aparecer como normal."
                : "O evento continua visível na agenda com a marca Cancelado, e deixa de aceitar reações e respostas."}
            </span>
          </p>
          <input type="hidden" name="evento" value={o.evento_id} />
          <input type="hidden" name="ocorrencia" value={o.ocorrencia_id} />
          <input type="hidden" name="versao" value={o.versao} />
          <input type="hidden" name="cancelar" value={desfazer ? "nao" : "sim"} />
          {repete && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 font-bold">Para quais datas?</legend>
              <Opcao tipo="radio" name="escopo" value="esta" checked={escopo === "esta"} onChange={() => setEscopo("esta")} rotulo="Só esta ocorrência" />
              <Opcao tipo="radio" name="escopo" value="todas" checked={escopo === "todas"} onChange={() => setEscopo("todas")} rotulo="Todas, daqui para a frente" />
            </fieldset>
          )}
          <Opcao tipo="caixa" name="avisar" rotulo="Avisar a igreja" dica="Sem marcar, ninguém é avisado." />
          <BotaoEnviar textoEnviando="Salvando...">{desfazer ? "Confirmar: desfazer cancelamento" : "Confirmar cancelamento"}</BotaoEnviar>
          <button type="button" onClick={() => setConfirmando(false)} className={classesBotao("secundario")}>
            Voltar
          </button>
        </form>
      )}
      <AcaoComConfirmacao
        rotulo="Excluir evento"
        rotuloConfirmar="Confirmar exclusão"
        alerta={`Excluir apaga o evento${repete ? " e todas as suas datas" : ""}, junto com as reações e as respostas de presença. Não dá para desfazer. Para manter o registro, prefira cancelar.${escalas > 0 ? ` ${escalas === 1 ? "1 escala ligada a este culto não é apagada, mas fica" : `${escalas} escalas ligadas a este culto não são apagadas, mas ficam`} sem culto.` : ""}`}
        acao={excluirEvento}
        campos={{ evento: o.evento_id }}
      />
    </div>
  );
}
