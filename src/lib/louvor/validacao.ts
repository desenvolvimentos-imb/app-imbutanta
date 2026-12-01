// Validação dos formulários da geração de escalas do Louvor (RF-001 a RF-004; ministros e
// restrições do mês entram na História 4). Mensagens em pt-BR. A regra final também está no banco.
import { z } from "zod";
import type { Resultado } from "@/lib/auth/validacao";

function validar<T>(esquema: z.ZodType<T>, entrada: unknown): Resultado<T> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, valor: r.data };
  return { ok: false, mensagem: r.error.issues[0]?.message ?? "Dado inválido." };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const esquemaId = z.string("Identificador inválido.").regex(UUID, "Identificador inválido.");

export const validarId = (v: unknown) => validar(esquemaId, v);

/** Sexo: vazio ou ausente significa "não informado" (remove o dado). */
export function validarSexo(v: unknown): Resultado<"masculino" | "feminino" | null> {
  if (v === null || v === undefined || v === "") return { ok: true, valor: null };
  if (v === "masculino" || v === "feminino") return { ok: true, valor: v };
  return { ok: false, mensagem: "Informe masculino ou feminino." };
}

export type DadosGrupo = { nome: string; integrantes: string[] };

const esquemaGrupo = z.object({
  nome: z
    .string("Informe o nome do grupo.")
    .trim()
    .min(1, "Informe o nome do grupo.")
    .min(2, "O nome do grupo precisa ter pelo menos 2 letras.")
    .max(60, "O nome do grupo pode ter no máximo 60 caracteres."),
  integrantes: z
    .array(esquemaId)
    .transform((ids) => [...new Set(ids)])
    .refine((ids) => ids.length >= 2, "Escolha pelo menos duas pessoas para o grupo."),
});

export const validarGrupo = (entrada: { nome: unknown; integrantes: unknown }): Resultado<DadosGrupo> =>
  validar(esquemaGrupo, entrada);

export type DadosDependencia = { dependente: string; requerida: string };

export function validarDependencia(entrada: { dependente: unknown; requerida: unknown }): Resultado<DadosDependencia> {
  const dependente = validarId(entrada.dependente);
  const requerida = validarId(entrada.requerida);
  if (!dependente.ok || !requerida.ok) return { ok: false, mensagem: "Escolha as duas pessoas." };
  if (dependente.valor === requerida.valor) return { ok: false, mensagem: "Escolha duas pessoas diferentes." };
  return { ok: true, valor: { dependente: dependente.valor, requerida: requerida.valor } };
}

export type DadosExcecao = { pessoa: string; funcaoA: string; funcaoB: string };

export function validarExcecao(entrada: { pessoa: unknown; funcaoA: unknown; funcaoB: unknown }): Resultado<DadosExcecao> {
  const pessoa = validarId(entrada.pessoa);
  const a = validarId(entrada.funcaoA);
  const b = validarId(entrada.funcaoB);
  if (!pessoa.ok) return { ok: false, mensagem: "Escolha a pessoa." };
  if (!a.ok || !b.ok) return { ok: false, mensagem: "Escolha as duas funções." };
  if (a.valor === b.valor) return { ok: false, mensagem: "Escolha duas funções diferentes." };
  return { ok: true, valor: { pessoa: pessoa.valor, funcaoA: a.valor, funcaoB: b.valor } };
}

// ===== Formulário de geração =====

export const EVENTO_PADRAO = "Culto";

export type DadosFormularioGeracao = { consulta: string; datas: string[]; evento: string; horario: string };

const esquemaGeracao = z.object({
  consulta: esquemaId,
  datas: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha datas válidas."))
    .min(1, "Escolha pelo menos uma data."),
  evento: z
    .string()
    .trim()
    .transform((v) => (v === "" ? EVENTO_PADRAO : v))
    .pipe(z.string().min(2, "O nome do evento precisa ter pelo menos 2 letras.").max(80, "O nome do evento pode ter no máximo 80 caracteres.")),
  horario: z.string("Informe o horário de início.").regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe o horário de início, como 19:00."),
});

/** Valida os campos do formulário de geração; o evento em branco vira "Culto". */
export function validarFormularioGeracao(entrada: {
  consulta: unknown; datas: unknown; evento: unknown; horario: unknown;
}): Resultado<DadosFormularioGeracao> {
  const r = validar(esquemaGeracao, entrada);
  if (!r.ok) return r;
  return { ok: true, valor: { ...r.valor, datas: [...new Set(r.valor.datas)].sort() } };
}

// ===== Ministros e restrições do mês (formulário de geração) =====

const esquemaDataOpcional = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha uma data válida."), z.literal(""), z.null()])
  .transform((v) => (v === "" || v === null ? null : v));

export type MinistroForm = { pessoa: string; data: string | null };

const esquemaMinistros = z.array(z.object({ pessoa: esquemaId, data: esquemaDataOpcional.default(null) }));

/** Lista de ministros do mês; cada item é uma pessoa e, opcionalmente, a data em que ministra. */
export const validarMinistros = (bruto: unknown): Resultado<MinistroForm[]> => validar(esquemaMinistros, bruto);

export type RestricaoForm =
  | { tipo: "funcao_proibida"; pessoa: string; funcao: string }
  | { tipo: "funcao_em_datas"; pessoa: string; funcao: string; datas: string[] }
  | { tipo: "limite_participacoes"; pessoa: string; limitePreferido: number; limiteMaximo: number | null };

const esquemaRestricoes = z.array(
  z.discriminatedUnion("tipo", [
    z.object({ tipo: z.literal("funcao_proibida"), pessoa: esquemaId, funcao: esquemaId }),
    z.object({
      tipo: z.literal("funcao_em_datas"), pessoa: esquemaId, funcao: esquemaId,
      datas: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha datas válidas.")).min(1, "Escolha pelo menos uma data para a restrição."),
    }),
    z.object({
      tipo: z.literal("limite_participacoes"), pessoa: esquemaId,
      limitePreferido: z.number("Informe o limite preferido.").int().min(0, "O limite não pode ser negativo.").max(10, "O limite pode ser de no máximo 10."),
      limiteMaximo: z.number().int().min(0).max(10, "O limite máximo pode ser de no máximo 10.").nullable().default(null),
    }),
  ]),
).superRefine((lista, ctx) => {
  lista.forEach((r, i) => {
    if (r.tipo === "limite_participacoes" && r.limiteMaximo !== null && r.limiteMaximo < r.limitePreferido) {
      ctx.addIssue({ code: "custom", path: [i], message: "O limite máximo não pode ser menor que o preferido." });
    }
  });
});

/** Restrições do mês: valem só para o mês informado e nunca são reaproveitadas em outro mês. */
export const validarRestricoes = (bruto: unknown): Resultado<RestricaoForm[]> => validar(esquemaRestricoes, bruto);
