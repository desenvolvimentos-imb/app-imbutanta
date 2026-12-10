"use client";
// Botão que grava algo SEM ser o envio de um <form> com `useFormStatus` (ações com `useTransition`, `useActionState` ou estado próprio):
// funcionalidade 023. Enquanto `ocupado`: indicador giratório ao lado do texto, o verbo do que acontece (`textoOcupado`, ou derivado do
// texto original), largura do botão mantida (a tela não mexe) e novos toques IGNORADOS (RF-023). Usa `aria-disabled` e não `disabled`
// para o foco do teclado não se perder no meio da ação; o clique é cancelado aqui, então um segundo toque nunca grava de novo.
import type { ButtonHTMLAttributes } from "react";
import { Girando } from "./base/Girando";
import { classesBotao, type TamanhoBotao, type Variante } from "./estilos-botao";
import { textoEnviandoDe } from "@/lib/navegacao/texto-enviando";
import { useLarguraEstavel } from "./useLarguraEstavel";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; tamanho?: TamanhoBotao; ocupado?: boolean; textoOcupado?: string };

export function BotaoDeAcao({ variante = "primario", tamanho = "padrao", ocupado = false, textoOcupado, className = "", children, onClick, style, type = "button", ...resto }: Props) {
  const { aoMontar, style: estiloDeLargura } = useLarguraEstavel<HTMLButtonElement>(ocupado);
  return (
    <button
      ref={aoMontar}
      type={type}
      className={`${classesBotao(variante, tamanho)} ${ocupado ? "gap-2 opacity-70" : ""} ${className}`.trim()}
      {...resto}
      style={{ ...style, ...estiloDeLargura }}
      aria-busy={ocupado || undefined}
      aria-disabled={ocupado || resto.disabled || undefined}
      onClick={(e) => {
        if (ocupado) {
          e.preventDefault(); // também barra o envio de formulário
          return;
        }
        onClick?.(e);
      }}
    >
      {ocupado ? (
        <>
          <Girando />
          {textoOcupado ?? textoEnviandoDe(children)}
        </>
      ) : (
        children
      )}
    </button>
  );
}
