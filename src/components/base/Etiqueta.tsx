// Etiqueta (pílula) de situação: confirmada, pendente, recusada, novo… SEMPRE com texto: a cor sozinha não diz nada a quem não
// distingue cores. O ícone é opcional e só reforça.
import type { ReactNode } from "react";
import { Icone, type NomeDoIcone } from "./Icone";

export type TomEtiqueta = "neutra" | "discreta" | "atencao" | "sucesso" | "erro";

const TONS: Record<TomEtiqueta, string> = {
  neutra: "bg-marca-clara text-marca",
  // Informação de apoio que não pede atenção (ex.: "Participante"): fundo de linha suave e texto principal.
  discreta: "bg-linha-suave text-tinta",
  atencao: "bg-atencao-fundo text-atencao-texto",
  sucesso: "bg-sucesso-fundo text-sucesso-texto",
  erro: "bg-erro-fundo text-erro-texto",
};

export function Etiqueta({ tom = "neutra", icone, className = "", children }: { tom?: TomEtiqueta; icone?: NomeDoIcone; className?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold leading-4 ${TONS[tom]} ${className}`.trim()}>
      {icone && <Icone nome={icone} tamanho={20} className="size-3.5" />}
      {children}
    </span>
  );
}
