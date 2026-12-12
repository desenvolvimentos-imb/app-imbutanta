"use client";
// Avisos ao líder antes de gravar uma vaga: não bloqueiam, mas pedem confirmação (FR-017, FR-018).
// "Continuar mesmo assim" reenvia o formulário com `ciente` (definido por `aoContinuar`); "Escolher outra pessoa" só fecha o aviso.
import { BotaoEnviar } from "@/components/Botao";
import { classesBotao } from "@/components/estilos-botao";
import { Icone } from "@/components/base/Icone";
import { textoDoAlerta, type Alerta } from "@/lib/escalas/alertas";

type Props = {
  alertas: Alerta[];
  aoDispensar: () => void;
  /** Reenvia o MESMO formulário com a ciência do líder (o formulário acrescenta `ciente`). */
  aoContinuar: (formData: FormData) => void;
};

export function AlertasVaga({ alertas, aoDispensar, aoContinuar }: Props) {
  if (alertas.length === 0) return null;
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-cartao border-2 border-atencao-texto bg-atencao-fundo p-4 text-atencao-texto">
      <p className="flex items-center gap-2 text-base font-extrabold">
        <Icone nome="alerta" tamanho={22} />
        Atenção
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-base">
        {alertas.map((a, i) => (
          <li key={i}>{textoDoAlerta(a)}</li>
        ))}
      </ul>
      <p className="text-base">Você pode continuar mesmo assim.</p>
      <BotaoEnviar formAction={aoContinuar}>Continuar mesmo assim</BotaoEnviar>
      <button type="button" onClick={aoDispensar} className={classesBotao("secundario")}>
        Escolher outra pessoa
      </button>
    </div>
  );
}
