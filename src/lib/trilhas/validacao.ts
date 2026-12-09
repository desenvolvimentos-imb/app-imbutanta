// Validação da FORMA dos dados das trilhas (RF-004, RF-005). A regra final (escopo, limites, permissões) está no banco (`salvar_trilha`); aqui se checa
// antes de chamar, para a pessoa receber uma mensagem que diz QUAL campo precisa de atenção. Mensagens em pt-BR.
import type { Resultado } from "@/lib/auth/validacao";
import { MAX_DESCRICAO, MAX_NOME, MAX_OBSERVACAO, MAX_PASSOS } from "@/lib/trilhas/limites";
import type { PassoEditavel } from "@/lib/trilhas/ordem";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validarId(v: unknown): Resultado<string> {
  return typeof v === "string" && UUID.test(v) ? { ok: true, valor: v } : { ok: false, mensagem: "Identificador inválido." };
}

export function validarNome(v: unknown): Resultado<string> {
  const nome = typeof v === "string" ? v.trim() : "";
  if (nome.length === 0) return { ok: false, mensagem: "Informe o nome da trilha." };
  if (nome.length > MAX_NOME) return { ok: false, mensagem: `O nome pode ter no máximo ${MAX_NOME} caracteres.` };
  return { ok: true, valor: nome };
}

export function validarDescricao(v: unknown): Resultado<string> {
  const texto = typeof v === "string" ? v.trim() : "";
  if (texto.length > MAX_DESCRICAO) return { ok: false, mensagem: `A descrição pode ter no máximo ${MAX_DESCRICAO} caracteres.` };
  return { ok: true, valor: texto };
}

/** "geral" (trilha da igreja) ou o id de um ministério. Devolve `null` para a igreja. */
export function validarEscopo(v: unknown): Resultado<string | null> {
  if (v === "geral") return { ok: true, valor: null };
  if (typeof v === "string" && UUID.test(v)) return { ok: true, valor: v };
  return { ok: false, mensagem: "Escolha para quem é a trilha." };
}

export function validarVersao(v: unknown): Resultado<number> {
  return typeof v === "number" && Number.isInteger(v) && v >= 1 ? { ok: true, valor: v } : { ok: false, mensagem: "Versão inválida. Recarregue a página." };
}

/** Confere os passos (até 30, sem repetir, observação curta) e monta o JSON que o banco espera, na ordem recebida. */
export function validarPassos(v: unknown): Resultado<{ estudo: string; observacao: string | null }[]> {
  if (!Array.isArray(v)) return { ok: false, mensagem: "Os passos da trilha estão inválidos. Recarregue a página." };
  if (v.length > MAX_PASSOS) return { ok: false, mensagem: `Uma trilha pode ter no máximo ${MAX_PASSOS} passos.` };
  const vistos = new Set<string>();
  const saida: { estudo: string; observacao: string | null }[] = [];
  for (const bruto of v as Partial<PassoEditavel>[]) {
    const id = validarId(bruto?.estudoId);
    if (!id.ok) return { ok: false, mensagem: "Um dos passos está inválido. Recarregue a página." };
    if (vistos.has(id.valor)) return { ok: false, mensagem: "O mesmo estudo não pode aparecer duas vezes na mesma trilha." };
    vistos.add(id.valor);
    const obs = typeof bruto?.observacao === "string" ? bruto.observacao.trim() : "";
    if (obs.length > MAX_OBSERVACAO) return { ok: false, mensagem: `A observação de um passo pode ter no máximo ${MAX_OBSERVACAO} caracteres.` };
    saida.push({ estudo: id.valor, observacao: obs === "" ? null : obs });
  }
  return { ok: true, valor: saida };
}
