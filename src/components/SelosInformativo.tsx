// Selos de um informativo: "Fixado", "Novo" e o escopo ("Geral" ou o nome do ministério). Sempre ícone ou
// texto legível, nunca só cor (acessibilidade, constituição I).
import { Etiqueta } from "@/components/base/Etiqueta";

export function SelosInformativo({
  ministerioNome,
  fixado,
  novo = false,
}: {
  /** Nulo = informativo geral. */
  ministerioNome: string | null;
  fixado?: boolean;
  novo?: boolean;
}) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {fixado && <Etiqueta tom="neutra" icone="informacao">Fixado</Etiqueta>}
      {novo && <Etiqueta tom="sucesso">Novo</Etiqueta>}
      <Etiqueta tom="neutra">{ministerioNome ?? "Geral"}</Etiqueta>
    </span>
  );
}
