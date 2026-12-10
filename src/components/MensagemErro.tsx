// Mensagens de um formulário ou de uma tela: faixa com ÍCONE + texto + cor da situação (funcionalidade 021). `role="alert"` faz o
// leitor de tela anunciar o erro na hora; as demais (`role="status"`) são anunciadas sem interromper.
import type { ReactNode } from "react";
import { Icone, type NomeDoIcone } from "@/components/base/Icone";

const FAIXA = "flex items-start gap-2.5 rounded-controle border-2 p-3 text-base font-medium";

function Faixa({ papel, classes, icone, children }: { papel: "alert" | "status"; classes: string; icone: NomeDoIcone; children: ReactNode }) {
  return (
    <p role={papel} className={`${FAIXA} ${classes}`}>
      <Icone nome={icone} tamanho={22} className="mt-px" />
      <span>{children}</span>
    </p>
  );
}

export function MensagemErro({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <Faixa papel="alert" classes="border-erro bg-erro-fundo text-erro-texto" icone="alerta">
      {texto}
    </Faixa>
  );
}

export function MensagemInfo({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <Faixa papel="status" classes="border-marca bg-marca-clara text-marca" icone="informacao">
      {texto}
    </Faixa>
  );
}

/** Aviso que não é erro de quem preencheu (ex.: sem conexão, serviço instável): âmbar, nunca vermelho. */
export function MensagemAtencao({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <Faixa papel="status" classes="border-atencao-texto bg-atencao-fundo text-atencao-texto" icone="alerta">
      {texto}
    </Faixa>
  );
}
