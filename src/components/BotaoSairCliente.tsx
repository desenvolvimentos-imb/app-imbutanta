"use client";
// O botão Sair, capaz de limpar o aparelho: antes de a ação de servidor `sair` rodar, apaga as respostas de quiz guardadas
// neste aparelho (o aparelho pode passar para outra pessoa). A ação de servidor continua exatamente a mesma.
import { sair } from "@/app/actions/sair";
import { limparTudo } from "@/lib/quiz/rascunho-local";
import { BotaoEnviar } from "./Botao";

export function BotaoSairCliente() {
  return (
    <form action={sair} onSubmit={() => limparTudo()}>
      <BotaoEnviar variante="secundario">Sair</BotaoEnviar>
    </form>
  );
}
