"use client";

import { useState } from "react";
import { copiarOrdem } from "@/app/(app)/agenda/[ocorrenciaId]/folha/acoes";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { formatarData } from "@/lib/escalas/datas";
import type { OrdemParaCopiar } from "@/lib/folha-culto/tipos";
import type { EnviarOrdem } from "./EditorDaOrdem";

export function CopiarOrdem({ ocorrencia, versao, origens, enviar, temRascunhoNovo }: {
  ocorrencia: string;
  versao: number;
  origens: OrdemParaCopiar[];
  enviar: EnviarOrdem;
  temRascunhoNovo: boolean;
}) {
  const [aberto, abrir] = useState(false);
  const [origem, escolher] = useState("");
  const [confirmar, pedirConfirmacao] = useState(false);

  function copiar(substituir: boolean) {
    pedirConfirmacao(false);
    enviar(() => copiarOrdem(ocorrencia, origem, versao, substituir), (resultado) => {
      if (!resultado.ok && resultado.confirmarSubstituicao) pedirConfirmacao(true);
    });
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button type="button" className={classesBotao("link")} aria-expanded={aberto}
        onClick={() => { abrir(!aberto); pedirConfirmacao(false); }}>Copiar de outro culto</button>
      {aberto && (origens.length === 0 ? <p>Nenhum outro culto tem ordem para copiar.</p> : (
        <>
          <label className={CLASSES_ROTULO + " w-full"}>
            Culto de origem
            <select className={CLASSES_CAMPO} value={origem}
              onChange={(evento) => { escolher(evento.target.value); pedirConfirmacao(false); }}>
              <option value="">Escolha um culto</option>
              {origens.map((culto) => (
                <option key={culto.ocorrencia_id} value={culto.ocorrencia_id}>
                  {culto.titulo} · {formatarData(culto.data)} · {culto.momentos} momentos
                </option>
              ))}
            </select>
          </label>
          {confirmar ? (
            <div className="flex flex-wrap gap-3">
              <p className="w-full text-sm">Os momentos atuais serão substituídos. A ordem copiada ficará em edição.</p>
              <button type="button" className={classesBotao("perigo") + " sm:w-auto"}
                onClick={() => copiar(true)}>Confirmar substituição</button>
              <button type="button" className={classesBotao("link")} onClick={() => pedirConfirmacao(false)}>Cancelar</button>
            </div>
          ) : (
            <button type="button" className={classesBotao("secundario") + " sm:w-auto"}
              disabled={!origem} onClick={() => temRascunhoNovo ? pedirConfirmacao(true) : copiar(false)}>Copiar</button>
          )}
        </>
      ))}
    </div>
  );
}
