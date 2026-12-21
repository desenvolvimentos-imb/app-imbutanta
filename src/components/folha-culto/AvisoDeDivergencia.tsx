import { Etiqueta } from "@/components/base/Etiqueta";
import { avisosDoCulto, ROTULO_CULTO_CANCELADO } from "@/lib/folha-culto/divergencia";

export function AvisoDeDivergencia({ cancelado = false, divergente, texto }: {
  cancelado?: boolean;
  divergente: boolean;
  texto?: string | null;
}) {
  const avisos = avisosDoCulto({ cancelado, divergente });
  if (avisos.length === 0) return null;

  return (
    <div className="flex flex-col items-start gap-1">
      {avisos.map((rotulo) => rotulo === ROTULO_CULTO_CANCELADO
        ? <Etiqueta key={rotulo} tom="erro" icone="fechar">{rotulo}</Etiqueta>
        : <Etiqueta key={rotulo} tom="atencao" icone="alerta">{rotulo}</Etiqueta>
      )}
      {divergente && texto && <p className="text-sm text-tinta-suave">{texto}</p>}
    </div>
  );
}
