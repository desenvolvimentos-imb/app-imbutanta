// Selos de um estudo: "Novo" e o escopo ("Da igreja" ou o nome do ministério). Sempre ícone ou texto legível,
// nunca só cor (acessibilidade, constituição I).
import { Etiqueta } from "@/components/base/Etiqueta";

export function SelosEstudo({
  ministerioNome,
  novo = false,
}: {
  /** Nulo = estudo geral (da igreja). */
  ministerioNome: string | null;
  novo?: boolean;
}) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {novo && <Etiqueta tom="sucesso">Novo</Etiqueta>}
      <Etiqueta tom="neutra" icone={ministerioNome ? "pessoas" : "casa"}>
        {ministerioNome ?? "Da igreja"}
      </Etiqueta>
    </span>
  );
}
