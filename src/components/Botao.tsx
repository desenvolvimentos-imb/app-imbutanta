"use client";
// Botões com alvo de toque grande (≥ 44 px, WCAG). BotaoEnviar desativa enquanto envia, evitando cliques duplos (ex.: cadastro criado
// duas vezes), e (funcionalidade 023) mostra na hora o indicador giratório e o verbo do que acontece ("Salvando...", "Publicando...")
// sem mudar a largura do botão. `textoEnviando` diz o verbo; sem ele, vem do verbo do próprio texto do botão ("Salvar…" → "Salvando...") ou, se não houver, "Enviando...".
import { useFormStatus } from "react-dom";
import type { ButtonHTMLAttributes } from "react";
import { Girando } from "./base/Girando";
import { classesBotao, type TamanhoBotao, type Variante } from "./estilos-botao";
import { textoEnviandoDe } from "@/lib/navegacao/texto-enviando";
import { useLarguraEstavel } from "./useLarguraEstavel";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; tamanho?: TamanhoBotao; textoEnviando?: string; /** Para formulários que enviam por `onSubmit` + `useTransition`, onde `useFormStatus` não enxerga o envio. */ enviando?: boolean };

export function BotaoEnviar({ variante = "primario", tamanho = "padrao", textoEnviando, enviando = false, className = "", children, disabled, style, ...resto }: Props) {
  const { pending: pendenteDoFormulario } = useFormStatus();
  const pending = pendenteDoFormulario || enviando;
  const { aoMontar, style: estiloDeLargura } = useLarguraEstavel<HTMLButtonElement>(pending);
  return (
    <button
      ref={aoMontar}
      type="submit"
      className={`${classesBotao(variante, tamanho)} ${pending ? "gap-2" : ""} ${className}`.trim()}
      {...resto}
      style={{ ...style, ...estiloDeLargura }}
      aria-busy={pending || undefined}
      disabled={pending || disabled}
    >
      {pending ? (
        <>
          <Girando />
          {textoEnviando ?? textoEnviandoDe(children)}
        </>
      ) : (
        children
      )}
    </button>
  );
}
