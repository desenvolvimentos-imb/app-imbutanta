// Selos de um estudo: "Novo" e o escopo ("Da igreja" ou o nome do ministério). Sempre ícone ou texto legível,
// nunca só cor (acessibilidade, constituição I).

const BASE = "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold";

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
      {novo && <span className={`${BASE} border-green-800 bg-green-50 text-green-950`}>Novo</span>}
      <span className={`${BASE} border-blue-900 bg-blue-50 text-blue-950`}>
        <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
          {ministerioNome ? (
            <path d="M8 1a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-6 13a6 6 0 0 1 12 0H2Z" />
          ) : (
            <path d="M8 .5 1 4v2h14V4L8 .5ZM2.5 7v5H2v1.5h12V12h-.5V7h-2v5H9V7H7v5H4.5V7h-2Z" />
          )}
        </svg>
        {ministerioNome ?? "Da igreja"}
      </span>
    </span>
  );
}
