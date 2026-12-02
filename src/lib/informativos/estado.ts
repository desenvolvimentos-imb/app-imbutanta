// Estado devolvido pelas Server Actions de informativo: o de qualquer formulário + os fixados do escopo,
// quando o limite de 3 foi atingido (a tela os lista, com link para editar cada um).
import type { EstadoForm } from "@/lib/auth/estado-form";

export type FixadoDoEscopo = { id: string; titulo: string };
export type EstadoInformativo = EstadoForm & { fixados?: FixadoDoEscopo[] };
