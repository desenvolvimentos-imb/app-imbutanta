"use client";
// Campo de senha com o botão "Mostrar"/"Ocultar" (funcionalidade 021, decisão D12): quem digita uma senha longa no celular
// pode conferir o que escreveu. O texto do botão é "Mostrar"/"Ocultar" e NÃO contém a palavra "senha" de propósito: os testes
// e os leitores de tela localizam o campo pelo rótulo "Senha", e um segundo elemento com essa palavra criaria ambiguidade.
// O nome do botão muda com o estado, então não usamos `aria-pressed` (os dois juntos fariam o leitor de tela anunciar o oposto).
// A senha só existe no campo: nada é guardado, e o botão não envia nada a ninguém.
// `manterAposErro`: depois de um erro do envio o React limpa os campos do formulário. No cadastro em dois passos isso obrigaria a
// pessoa a voltar ao passo 1 só para digitar a senha de novo; com a opção, o valor fica na memória DESTA tela (nunca no aparelho).
import { useState } from "react";
import { Icone } from "@/components/base/Icone";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "./estilos-campo";

type Props = {
  nome: string;
  rotulo: string;
  erro?: string;
  dica?: string;
  autoComplete?: string;
  obrigatorio?: boolean;
  idCampo?: string;
  manterAposErro?: boolean;
};

export function CampoSenha({ nome, rotulo, erro, dica, autoComplete, obrigatorio = true, idCampo, manterAposErro = false }: Props) {
  const [visivel, setVisivel] = useState(false);
  const [digitada, setDigitada] = useState("");
  const id = idCampo ?? nome;
  const idErro = `${id}-erro`;
  const idDica = `${id}-dica`;
  const descricao = [erro ? idErro : null, dica ? idDica : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={CLASSES_ROTULO}>
        {rotulo}
      </label>
      <div className="relative">
        <input
          id={id}
          name={nome}
          type={visivel ? "text" : "password"}
          required={obrigatorio}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao}
          {...(manterAposErro ? { value: digitada, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDigitada(e.target.value) } : {})}
          className={`${CLASSES_CAMPO} pr-28`}
        />
        <button
          type="button"
          aria-controls={id}
          onClick={() => setVisivel((v) => !v)}
          className="absolute right-1.5 top-1/2 inline-flex min-h-11 -translate-y-1/2 items-center gap-1.5 rounded-lg px-3 text-sm font-bold text-marca hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-marca"
        >
          <Icone nome={visivel ? "olho-cortado" : "olho"} className="size-[18px]" />
          {visivel ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {dica && (
        <p id={idDica} className={CLASSES_DICA}>
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} className={CLASSES_ERRO}>
          <Icone nome="alerta" className="size-[18px]" />
          {erro}
        </p>
      )}
    </div>
  );
}
