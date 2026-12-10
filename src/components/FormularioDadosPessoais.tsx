"use client";
// Formulário dos dados pessoais, compartilhado por "Complete seu cadastro" e "Minha conta" (RF-004, RF-009, RF-021).
// Os erros vêm do servidor, por campo, e o que foi digitado volta preenchido.
import { useActionState, type ReactNode } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { CaixaIdade } from "@/components/CaixaIdade";
import { Campo } from "@/components/Campo";
import { CampoSexo } from "@/components/CampoSexo";
import { CampoTelefone } from "@/components/CampoTelefone";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { PaisTelefone } from "@/lib/telefone/tipos";

type Props = {
  acao: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
  /** Valores já conhecidos (da conta), usados quando a ação ainda não devolveu nada. */
  iniciais?: { nome?: string; sexo?: string; telefone?: string; pais?: string };
  /** Lista de países (já pronta, do servidor) para o telefone internacional. */
  paises: PaisTelefone[];
  /** Mostra o campo do nome (Minha conta). */
  comNome?: boolean;
  /** Mostra a confirmação de idade (conta pendente que ainda não confirmou). */
  comIdade?: boolean;
  textoBotao: string;
  /** Página para onde ir depois de salvar (só conta aprovada). */
  voltar?: string;
  /** Campos extras (ex.: ministérios) antes do botão. */
  children?: ReactNode;
  /** Botões extras ao lado do principal (ex.: "Agora não"). */
  extras?: ReactNode;
};

export function FormularioDadosPessoais({ acao, iniciais, paises, comNome, comIdade, textoBotao, voltar, children, extras }: Props) {
  const [estado, enviar] = useActionState<EstadoForm, FormData>(acao, {});
  const v = estado.valores ?? {};
  return (
    <form action={enviar} noValidate className="flex flex-col gap-4">
      {voltar && <input type="hidden" name="voltar" value={voltar} />}
      <MensagemErro texto={estado.erro} />
      {estado.info && <MensagemInfo texto={estado.info} />}
      {comNome && (
        <Campo nome="nome" rotulo="Nome" autoComplete="name" erro={estado.erros?.nome} defaultValue={v.nome ?? iniciais?.nome} />
      )}
      <CampoSexo erro={estado.erros?.sexo} defaultValue={v.sexo ?? iniciais?.sexo} />
      <CampoTelefone
        erro={estado.erros?.telefone}
        erroPais={estado.erros?.telefone_pais}
        paises={paises}
        salvo={v.telefone !== undefined ? { digitado: v.telefone, modo: v.telefone_modo, pais: v.telefone_pais } : { e164: iniciais?.telefone, pais: iniciais?.pais }}
      />
      {children}
      {comIdade && <CaixaIdade erro={estado.erros?.maioridade} marcada={v.maioridade === "on"} />}
      <BotaoEnviar tamanho="formulario">{textoBotao}</BotaoEnviar>
      {extras}
    </form>
  );
}
