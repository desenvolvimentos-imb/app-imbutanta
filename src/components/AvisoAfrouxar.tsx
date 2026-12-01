// Aviso de consequência ao desativar ou afrouxar uma regra OBRIGATÓRIA (006, RF-012). Explica em linguagem
// simples o que muda; só grava depois de "Entendi, alterar" (um botão de envio com `confirmou=1`).
import { BotaoEnviar } from "./Botao";

export function AvisoAfrouxar({ consequencia }: { consequencia: string }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950">
      <p className="font-semibold"><span aria-hidden="true">⚠ </span>Esta mudança afrouxa uma regra obrigatória</p>
      <p>{consequencia}</p>
      <BotaoEnviar variante="perigo" name="confirmou" value="1">Entendi, alterar</BotaoEnviar>
    </div>
  );
}
