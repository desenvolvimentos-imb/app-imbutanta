"use client";
// `<input>` de prosa de uma linha com "Incluir referência" (feature 030, T035). Só é usado por `Campo` com `tipo="prosa"`.
// Mantém exatamente os atributos do input comum de `Campo`.
import { useRef } from "react";
import { ReferenciaNoCampo } from "@/components/biblia/ReferenciaNoCampo";
import { useReferenciaNoCampo } from "@/components/biblia/useReferenciaNoCampo";
import { CLASSES_CAMPO } from "@/components/estilos-campo";
import type { Catalogo } from "@/lib/biblia/catalogo";

export function InputProsa({
  id,
  nome,
  rotulo,
  obrigatorio,
  maxLength,
  autoComplete,
  defaultValue,
  autoFocus,
  invalido,
  descricao,
  catalogo,
}: {
  id: string;
  nome: string;
  rotulo: string;
  obrigatorio: boolean;
  maxLength?: number;
  autoComplete?: string;
  defaultValue?: string;
  autoFocus?: boolean;
  invalido: boolean;
  descricao?: string;
  catalogo?: Catalogo;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const controle = useReferenciaNoCampo({ campoRef: ref, ativo: true, textoInicial: defaultValue ?? "" });
  return (
    <>
      <input
        ref={ref}
        id={id}
        name={nome}
        type="text"
        required={obrigatorio}
        maxLength={maxLength}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        aria-invalid={invalido ? true : undefined}
        aria-describedby={descricao}
        className={CLASSES_CAMPO}
      />
      <ReferenciaNoCampo controle={controle} nome={nome} nomeDoCampo={rotulo} limite={maxLength} catalogo={catalogo} />
    </>
  );
}
