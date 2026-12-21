"use client";

import { publicarOrdem } from "@/app/(app)/agenda/[ocorrenciaId]/folha/acoes";
import { classesBotao } from "@/components/estilos-botao";
import type { EnviarOrdem } from "./EditorDaOrdem";

export function PublicarOrdem({ ocorrencia, versao, publicada, temMomentos, alterada, enviar }: {
  ocorrencia: string;
  versao: number;
  publicada: boolean;
  temMomentos: boolean;
  alterada: boolean;
  enviar: EnviarOrdem;
}) {
  return (
    <>
      <button type="button" className={classesBotao("secundario") + " sm:w-auto"}
        disabled={!publicada && !temMomentos}
        onClick={() => enviar(() => publicarOrdem(ocorrencia, versao, !publicada))}>
        {publicada ? "Despublicar" : "Publicar"}
      </button>
      {alterada && <p className="text-sm text-tinta-suave">A publicação muda apenas para a ordem salva. O rascunho continua aqui.</p>}
    </>
  );
}
