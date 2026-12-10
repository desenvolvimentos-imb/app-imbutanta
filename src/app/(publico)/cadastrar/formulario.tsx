"use client";
// Criar conta em DOIS PASSOS, num único `<form>` (funcionalidade 021, decisão D11): o passo 1 (nome, email e senha) e o passo 2
// ("Sobre você": sexo, telefone, ministérios e idade) estão ambos no HTML, e o inativo fica `hidden`. Assim "Continuar" é só trocar
// qual passo aparece: não valida nada, não faz requisição e não guarda nada (nem localStorage, nem sessionStorage, nem cookie); a
// senha em particular só existe dentro do campo. O servidor valida tudo junto no envio e, se houver erro, a tela reabre no passo do
// primeiro campo com erro (ver `passoInicial`). A ação `cadastrar` não mudou.
import { useActionState, useEffect, useRef, useState } from "react";
import { CaixaIdade } from "@/components/CaixaIdade";
import { Campo } from "@/components/Campo";
import { CampoSenha } from "@/components/CampoSenha";
import { CampoSexo } from "@/components/CampoSexo";
import { CampoTelefone } from "@/components/CampoTelefone";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { SeletorMinisterios } from "@/components/SeletorMinisterios";
import { classesBotao } from "@/components/estilos-botao";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { PassosDoFormulario } from "@/components/padroes/PassosDoFormulario";
import { passoInicial, type PassoDoCadastro } from "@/lib/auth/passo-do-cadastro";
import type { Ministerio } from "@/lib/ministerios/consultas";
import type { PaisTelefone } from "@/lib/telefone/tipos";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { cadastrar } from "./actions";

type Props = {
  ministerios: Ministerio[];
  paises: PaisTelefone[];
  /** O botão do Google e o separador: só fazem sentido no passo 1. Vêm prontos do servidor. */
  topoDoPasso1: React.ReactNode;
};

export function FormularioCadastro({ ministerios, paises, topoDoPasso1 }: Props) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(cadastrar, {});
  const [passo, setPasso] = useState<PassoDoCadastro>(1);
  const indicador = useRef<HTMLDivElement>(null);
  const primeiraVez = useRef(true);

  // O servidor devolveu erros: abre o passo do primeiro campo com erro. (Ajuste durante a renderização, o padrão do React para
  // "reagir a uma mudança de valor" sem efeito: o estado novo só chega quando o envio termina.)
  const [respostaVista, setRespostaVista] = useState(estado);
  if (estado !== respostaVista) {
    setRespostaVista(estado);
    if (estado.erros) setPasso(passoInicial(estado.erros));
  }

  // Ao trocar de passo, o foco vai para o indicador ("Passo 2 de 2"): o leitor de tela anuncia onde a pessoa está.
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    indicador.current?.focus();
    indicador.current?.scrollIntoView({ block: "start" });
  }, [passo]);

  if (estado.info) return <MensagemInfo texto={estado.info} />;

  return (
    <>
      <div hidden={passo !== 1} className="flex flex-col gap-6">
        {topoDoPasso1}
      </div>

      <form action={acao} noValidate className="flex flex-col gap-4">
        <div ref={indicador} tabIndex={-1} className="focus:outline-none">
          <PassosDoFormulario passo={passo} total={2} />
        </div>
        <MensagemErro texto={estado.erro} />

        <div hidden={passo !== 1} className="flex flex-col gap-4">
          <Campo nome="nome" rotulo="Nome" autoComplete="name" erro={estado.erros?.nome} defaultValue={estado.valores?.nome} />
          <Campo nome="email" rotulo="Email" tipo="email" autoComplete="email" erro={estado.erros?.email} defaultValue={estado.valores?.email} />
          <CampoSenha nome="senha" rotulo="Senha" autoComplete="new-password" dica="Pelo menos 8 caracteres, com letras e números." erro={estado.erros?.senha} manterAposErro />
        </div>

        <div hidden={passo !== 2} className="flex flex-col gap-4">
          <h2 className="text-xl">Sobre você</h2>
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
        </div>

        {/* Passo 1: só "Continuar" (sem botão de envio no HTML, então Enter num campo não envia o formulário pela metade). */}
        {passo === 1 ? (
          <BarraDeAcao>
            <button type="button" onClick={() => setPasso(2)} className={classesBotao("primario", "formulario")}>
              Continuar
            </button>
          </BarraDeAcao>
        ) : (
          <BarraDeAcao>
            <BotaoEnviar tamanho="formulario">Criar conta</BotaoEnviar>
            <button type="button" onClick={() => setPasso(1)} className={classesBotao("secundario", "formulario")}>
              Voltar
            </button>
          </BarraDeAcao>
        )}
      </form>
    </>
  );
}
