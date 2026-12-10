// Estado devolvido pelas Server Actions da Agenda: o de qualquer formulário + a versão atual quando alguém editou ao mesmo tempo (feature 024, RF-028).
import type { EstadoForm } from "@/lib/auth/estado-form";

export type EstadoEvento = EstadoForm & {
  /** Versão que está no banco agora (só no conflito): "Salvar mesmo assim" reenvia com ela, sem perder o texto. */
  versaoAtual?: number;
};
