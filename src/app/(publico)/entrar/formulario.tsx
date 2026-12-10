"use client";
import Link from "next/link";
import { useActionState } from "react";
import { Campo } from "@/components/Campo";
import { CampoSenha } from "@/components/CampoSenha";
import { BotaoEnviar } from "@/components/Botao";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { entrar } from "./actions";

export function FormularioEntrar({ voltar, erroInicial }: { voltar?: string; erroInicial?: string }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(entrar, {});

  return (
    <form action={acao} noValidate className="flex flex-col gap-4">
      <MensagemErro texto={estado.erro ?? erroInicial} />
      <input type="hidden" name="voltar" value={voltar ?? ""} />
      <Campo nome="email" rotulo="Email" tipo="email" autoComplete="email" defaultValue={estado.valores?.email} />
      <CampoSenha nome="senha" rotulo="Senha" autoComplete="current-password" />
      <Link href="/recuperar-senha" className={`${classesBotao("link")} -mt-2 self-end`}>
        Esqueci a minha senha
      </Link>
      <BotaoEnviar tamanho="formulario">Entrar</BotaoEnviar>
    </form>
  );
}
