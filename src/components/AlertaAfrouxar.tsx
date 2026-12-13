// Aviso de consequência ao desativar ou afrouxar uma regra OBRIGATÓRIA (006, RF-012). Explica em linguagem
// simples o que muda; só grava depois de "Entendi, alterar" (um botão de envio com `confirmou=1`).
import { BotaoEnviar } from "./Botao";
import { Icone } from "./base/Icone";

export function AlertaAfrouxar({ consequencia }: { consequencia: string }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base text-atencao-texto">
      <Icone nome="alerta" tamanho={22} className="mt-px" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="font-bold">Esta mudança afrouxa uma regra obrigatória</p>
        <p>{consequencia}</p>
        <BotaoEnviar variante="perigo" name="confirmou" value="1" className="sm:w-fit sm:self-start sm:px-8">Entendi, alterar</BotaoEnviar>
      </div>
    </div>
  );
}
