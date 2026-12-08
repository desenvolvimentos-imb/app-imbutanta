"use client";
// Confirmar identidade para baixar os dados (feature 014): senha (a pessoa já está logada, então o e-mail é só mostrado) ou Google.
import { useActionState } from "react";
import { confirmarComGoogle, confirmarComSenha } from "@/app/(titular)/meus-dados/confirmar/actions";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { BotaoEnviar } from "./Botao";
import { Campo } from "./Campo";
import { MensagemErro } from "./MensagemErro";

export function ConfirmarComSenha({ formato }: { formato: string }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(confirmarComSenha, {});
  return (
    <form action={acao} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="formato" value={formato} />
      <MensagemErro texto={estado.erro} />
      <Campo nome="senha" rotulo="Senha" tipo="password" autoComplete="current-password" erro={estado.erros?.senha} />
      <BotaoEnviar>Confirmar</BotaoEnviar>
    </form>
  );
}

export function ConfirmarComGoogle({ formato }: { formato: string }) {
  return (
    <form action={confirmarComGoogle}>
      <input type="hidden" name="formato" value={formato} />
      <BotaoEnviar variante="secundario">Confirmar com o Google</BotaoEnviar>
    </form>
  );
}
