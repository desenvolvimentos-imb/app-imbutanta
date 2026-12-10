// Estado devolvido pelas Server Actions da Agenda: o de qualquer formulário + a versão atual quando alguém editou ao mesmo tempo (feature 024, RF-028).
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { TotalDePresenca, TotalDeReacao } from "@/lib/agenda/consultas";

export type EstadoEvento = EstadoForm & {
  /** Versão que está no banco agora (só no conflito): "Salvar mesmo assim" reenvia com ela, sem perder o texto. */
  versaoAtual?: number;
};

/** Resposta das ações de reagir e de confirmar presença: os totais novos, ou o erro (o estado anterior continua na tela). */
export type ResultadoDeReacao = { ok: true; totais: TotalDeReacao[] } | { ok: false; erro: string };
export type ResultadoDePresenca = { ok: true; totais: TotalDePresenca[] } | { ok: false; erro: string };
