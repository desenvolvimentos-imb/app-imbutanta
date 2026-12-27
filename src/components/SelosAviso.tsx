// Selos de um aviso: "Fixado", "Novo" e o escopo ("Geral" ou o nome do ministério). Sempre ícone ou
// texto legível, nunca só cor (acessibilidade, constituição I).
import { Etiqueta } from "@/components/base/Etiqueta";
import { SeloNovo } from "@/components/SeloNovo";

export function SelosAviso({
  ministerioNome,
  fixado,
  novo,
}: {
  /** Nulo = aviso geral. */
  ministerioNome: string | null;
  fixado?: boolean;
  /** O id do item, quando é recente: o selo some depois que a pessoa o abre neste aparelho. */
  novo?: string | false;
}) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {fixado && <Etiqueta tom="neutra" icone="informacao">Fixado</Etiqueta>}
      {novo && <SeloNovo id={novo} />}
      <Etiqueta tom="neutra">{ministerioNome ?? "Geral"}</Etiqueta>
    </span>
  );
}
