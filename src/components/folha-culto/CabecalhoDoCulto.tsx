import { Etiqueta } from "@/components/base/Etiqueta";
import { textoDaData, textoDoHorario } from "@/lib/agenda/formatar";
import { ROTULO_DIVERGENCIA } from "@/lib/folha-culto/divergencia";
import type { CultoDaFolha } from "@/lib/folha-culto/tipos";

export function CabecalhoDoCulto({ culto, divergente }: { culto: CultoDaFolha; divergente: boolean }) {
  return (
    <header className="flex flex-col gap-2 break-words">
      <h1 className="text-[28px] leading-tight">{culto.titulo}</h1>
      <p className="text-base text-tinta-suave">
        {textoDaData(culto.data)} · {textoDoHorario(culto)}
      </p>
      {culto.local && <p className="text-base text-tinta">{culto.local}</p>}
      {(culto.cancelada || divergente) && (
        <div className="flex flex-wrap gap-2">
          {culto.cancelada && <Etiqueta tom="erro" icone="fechar">Cancelado</Etiqueta>}
          {divergente && <Etiqueta tom="atencao" icone="alerta">{ROTULO_DIVERGENCIA}</Etiqueta>}
        </div>
      )}
    </header>
  );
}
