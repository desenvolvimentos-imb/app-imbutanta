// Selos de um informativo: "Fixado", "Novo" e o escopo ("Geral" ou o nome do ministério). Sempre ícone ou
// texto legível, nunca só cor (acessibilidade, constituição I).

const BASE = "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold";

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
      {fixado && (
        <span className={`${BASE} border-slate-700 bg-slate-100 text-slate-900`}>
          <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
            <path d="M9.828.722a.5.5 0 0 1 .354.146l4.95 4.95a.5.5 0 0 1-.707.707l-.71-.71-3.18 3.18a3.2 3.2 0 0 1-.4 3.8.5.5 0 0 1-.707 0L6.5 10.2 2.6 14.1a.5.5 0 1 1-.7-.7l3.9-3.9-2.6-2.6a.5.5 0 0 1 0-.7 3.2 3.2 0 0 1 3.8-.4l3.18-3.18-.71-.71a.5.5 0 0 1 .35-.85Z" />
          </svg>
          Fixado
        </span>
      )}
      {novo && <span className={`${BASE} border-green-800 bg-green-50 text-green-950`}>Novo</span>}
      <span className={`${BASE} border-blue-900 bg-blue-50 text-blue-950`}>{ministerioNome ?? "Geral"}</span>
    </span>
  );
}
