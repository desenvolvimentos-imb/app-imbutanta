// Selos de um estudo: "Novo" e o escopo ("Da igreja" ou o nome do ministério). Sempre ícone ou texto legível,
// nunca só cor (acessibilidade, constituição I).
import { Etiqueta } from "@/components/base/Etiqueta";
import { SeloNovo } from "@/components/SeloNovo";

export function SelosEstudo({
  ministerioNome,
  novo,
}: {
  /** Nulo = estudo geral (da igreja). */
  ministerioNome: string | null;
  /** O id do item, quando é recente: o selo some depois que a pessoa o abre neste aparelho. */
  novo?: string | false;
}) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {novo && <SeloNovo id={novo} />}
      <Etiqueta tom="neutra" icone={ministerioNome ? "pessoas" : "casa"}>
        {ministerioNome ?? "Da igreja"}
      </Etiqueta>
    </span>
  );
}
