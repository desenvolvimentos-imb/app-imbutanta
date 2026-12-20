"use client";
// Liga um `<input>`/`<textarea>` NÃO controlado ao seletor "Incluir referência" (feature 030, T035). Guarda texto, última seleção e
// anotações em estado; atualiza por eventos do próprio campo (input, select, keyup, click, blur). Edições que não geram `input`
// (botões Negrito/Lista do `EditorTexto`) chamam `sincronizar()`. As regras de verdade estão em `lib/biblia/campo-prosa.ts`.
import { useCallback, useEffect, useState, type RefObject } from "react";
import { aplicarInclusao, estadoInicial, lerDoCampo, restaurarSelecao, type EstadoDoCampo } from "@/lib/biblia/campo-prosa";
import type { InclusaoConfirmada } from "@/components/biblia/IncluirReferencia";
import type { Anotacao } from "@/lib/biblia/validacao";

type Elemento = HTMLInputElement | HTMLTextAreaElement;

/** Troca o valor pelo setter nativo e emite `input`: o React (onChange) e os contadores enxergam a mudança como se fosse digitada. */
function definirValorNativo(campo: Elemento, valor: string) {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(campo, valor);
  campo.dispatchEvent(new Event("input", { bubbles: true }));
}

const EVENTOS = ["input", "select", "keyup", "click", "blur"] as const;

export function useReferenciaNoCampo({
  campoRef,
  ativo,
  textoInicial,
  anotacoesIniciais,
  aoMudarAnotacoes,
}: {
  campoRef: RefObject<Elemento | null>;
  ativo: boolean;
  textoInicial: string;
  anotacoesIniciais?: readonly Anotacao[];
  aoMudarAnotacoes?: (anotacoes: Anotacao[]) => void;
}) {
  const [estado, setEstado] = useState<EstadoDoCampo>(() => estadoInicial(textoInicial, anotacoesIniciais));

  const sincronizar = useCallback(() => {
    const campo = campoRef.current;
    if (campo) setEstado((e) => lerDoCampo(e, campo));
  }, [campoRef]);

  useEffect(() => {
    const campo = campoRef.current;
    if (!ativo || !campo) return;
    for (const nome of EVENTOS) campo.addEventListener(nome, sincronizar);
    return () => {
      for (const nome of EVENTOS) campo.removeEventListener(nome, sincronizar);
    };
  }, [ativo, campoRef, sincronizar]);

  useEffect(() => {
    if (ativo) aoMudarAnotacoes?.(estado.anotacoes);
  }, [ativo, estado.anotacoes, aoMudarAnotacoes]);

  const inserir = useCallback(
    (r: InclusaoConfirmada) => {
      const campo = campoRef.current;
      if (!campo) return;
      // O `input` emitido dentro de `aplicarInclusao` enfileira uma leitura; a atribuição abaixo vem depois e prevalece (traz as anotações novas).
      setEstado(aplicarInclusao(campo, r, (v) => definirValorNativo(campo, v)));
    },
    [campoRef],
  );

  const cancelar = useCallback(() => {
    const campo = campoRef.current;
    if (campo) restaurarSelecao(campo, estado);
  }, [campoRef, estado]);

  return { estado, sincronizar, inserir, cancelar };
}
