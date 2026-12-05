"use client";
import { useActionState } from "react";
import { CaixaIdade } from "@/components/CaixaIdade";
import { Campo } from "@/components/Campo";
import { CampoSexo } from "@/components/CampoSexo";
import { CampoTelefone } from "@/components/CampoTelefone";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { SeletorMinisterios } from "@/components/SeletorMinisterios";
import type { Ministerio } from "@/lib/ministerios/consultas";
import type { PaisTelefone } from "@/lib/telefone/tipos";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { cadastrar } from "./actions";

export function FormularioCadastro({ ministerios, paises }: { ministerios: Ministerio[]; paises: PaisTelefone[] }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(cadastrar, {});

  if (estado.info) return <MensagemInfo texto={estado.info} />;

  return (
    <form action={acao} noValidate className="flex flex-col gap-4">
      <MensagemErro texto={estado.erro} />
      <Campo nome="nome" rotulo="Nome" autoComplete="name" erro={estado.erros?.nome} defaultValue={estado.valores?.nome} />
      <Campo nome="email" rotulo="Email" tipo="email" autoComplete="email" erro={estado.erros?.email} defaultValue={estado.valores?.email} />
      <Campo
        nome="senha"
        rotulo="Senha"
        tipo="password"
        autoComplete="new-password"
        dica="Pelo menos 8 caracteres, com letras e números."
        erro={estado.erros?.senha}
      />
      <CampoSexo erro={estado.erros?.sexo} defaultValue={estado.valores?.sexo} />
      <CampoTelefone
        erro={estado.erros?.telefone}
        erroPais={estado.erros?.telefone_pais}
        paises={paises}
        salvo={estado.valores ? { digitado: estado.valores.telefone, modo: estado.valores.telefone_modo, pais: estado.valores.telefone_pais } : undefined}
      />
      <SeletorMinisterios
        ministerios={ministerios}
        legenda="Ministérios de que você participa (opcional)"
        dica="Marcar é só um pedido: o líder de cada ministério decide se aceita."
      />
      <CaixaIdade erro={estado.erros?.maioridade} marcada={estado.valores?.maioridade === "on"} />
      <BotaoEnviar>Criar conta</BotaoEnviar>
    </form>
  );
}
