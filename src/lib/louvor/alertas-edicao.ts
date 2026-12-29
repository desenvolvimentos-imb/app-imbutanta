// Aviso na edição manual de uma vaga (RF-041): se a edição FAZ NASCER uma violação de um limite
// obrigatório (segunda participação de pessoa de Vocal 3 no mês; duas vagas no mesmo culto sem
// exceção de acúmulo), o app avisa e deixa continuar; o que o líder aceita vira "exceção feita pelo
// líder". Compara a conferência antes e depois da edição hipotética, com o MESMO verificador da
// conferência (a regra vive num lugar só). O que a troca desfaz sem
// ser um limite (composição de vozes, dependência, vez a mais no mês) sai de `combinadosDesfeitos` (037) e só avisa.
import type { DadosLouvor, VagaEscala } from "./tipos";
import { verificar } from "./verificar";
import type { AlertaCombinado, AlertaLimiteRegra } from "@/lib/escalas/alertas";
import { criarContexto } from "./contexto";
import { codigosAceitaveis } from "./regras";

export type EdicaoDeVaga = {
  escalaId: string;
  /** Vaga que está sendo alterada; `null` quando é uma vaga nova. */
  vagaId: string | null;
  funcaoId: string;
  rotulo: string;
  pessoaId: string | null;
};

/** O mesmo tipo do aviso de escala (a tela e o texto vivem em `lib/escalas/alertas.ts`). */
export type { AlertaLimiteRegra } from "@/lib/escalas/alertas";

export const chaveDaViolacao = (v: { codigo: string; data: string; pessoaId: string | null; dados: Record<string, unknown> }) =>
  `${v.codigo}|${v.data}|${v.pessoaId}|${String(v.dados.motivo ?? "")}|${String(v.dados.escalaId ?? "")}`;

/** Aplica a edição ao retrato, sem gravar nada. */
export function aposAEdicao(dados: DadosLouvor, e: EdicaoDeVaga): DadosLouvor | null {
  const escala = dados.escalas.find((x) => x.id === e.escalaId);
  if (!escala) return null;
  const nova: VagaEscala = { id: e.vagaId ?? undefined, funcaoId: e.funcaoId, rotulo: e.rotulo, pessoaId: e.pessoaId };
  const vagas = e.vagaId && escala.vagas.some((v) => v.id === e.vagaId)
    ? escala.vagas.map((v) => (v.id === e.vagaId ? nova : v))
    : [...escala.vagas, nova];
  return { ...dados, escalas: dados.escalas.map((x) => (x.id === escala.id ? { ...x, vagas } : x)) };
}

export function alertasDeEdicao(dados: DadosLouvor, edicao: EdicaoDeVaga): AlertaLimiteRegra[] {
  const depois = aposAEdicao(dados, edicao);
  if (!depois) return [];
  const antes = new Set(verificar(dados).violacoes.map(chaveDaViolacao));
  const ctx = criarContexto(dados);
  // Mesmo conjunto que o líder pode aceitar como exceção na conferência (limites obrigatórios e "uma função por culto").
  const regrasComAlerta = codigosAceitaveis(dados.regras);
  const alertas: AlertaLimiteRegra[] = [];
  const jaAvisados = new Set<string>();
  for (const v of verificar(depois).violacoes) {
    if (!regrasComAlerta.has(v.codigo) || v.pessoaId === null || antes.has(chaveDaViolacao(v))) continue;
    const k = `${v.codigo}|${v.pessoaId}`;
    if (jaAvisados.has(k)) continue;
    jaAvisados.add(k);
    const parametros = dados.regras.find((r) => r.codigo === v.codigo)?.parametros ?? {};
    alertas.push({
      tipo: "limite_regra", regra: v.codigo, pessoaId: v.pessoaId, pessoa: ctx.nome(v.pessoaId),
      // O texto do aviso precisa da função e do máximo (limite por função) ou do teto (limite mensal rígido).
      ...(v.dados.motivo === "acima_do_limite_rigido" ? { limite: Number(v.dados.limite) } : {}),
      ...(v.dados.motivo === "segunda_participacao" || v.dados.motivo === "vaga_vocal_principal"
        ? { funcao: String(parametros.funcao ?? "Vocal 3"), maximo: Number(parametros.maximo_por_mes ?? 1) } : {}),
    });
  }
  return alertas;
}

/** Quantos cultos do mês cada pessoa serve. */
export function vezesNoMes(dados: DadosLouvor): Map<string, number> {
  const vezes = new Map<string, number>();
  for (const e of dados.escalas) {
    for (const p of new Set(e.vagas.map((v) => v.pessoaId))) if (p !== null) vezes.set(p, (vezes.get(p) ?? 0) + 1);
  }
  return vezes;
}

/** O que a edição desfaz sem ser um limite obrigatório. Vale também para tirar alguém (`pessoaId` nulo). */
export function combinadosDesfeitos(dados: DadosLouvor, edicao: EdicaoDeVaga): AlertaCombinado[] {
  const depois = aposAEdicao(dados, edicao);
  if (!depois) return [];
  const ctx = criarContexto(dados);
  const antes = new Set(verificar(dados).violacoes.map(chaveDaViolacao));
  const textos: string[] = [];
  for (const v of verificar(depois).violacoes) {
    if (antes.has(chaveDaViolacao(v))) continue;
    if (v.dados.motivo === "composicao_diferente") textos.push(`${fraseDaComposicao(ctx.params.composicao)} deixa de valer neste culto.`);
    if (v.codigo === "dependencia_pessoas") {
      textos.push(`${ctx.nome(v.pessoaId!)} só serve quando ${ctx.nome(String(v.dados.requeridaId))} servir, e ficaria sem ${ctx.nome(String(v.dados.requeridaId))} neste culto.`);
    }
  }
  if (edicao.pessoaId !== null) {
    const limite = ctx.limitePreferido(edicao.pessoaId);
    const [era, seria] = [vezesNoMes(dados).get(edicao.pessoaId) ?? 0, vezesNoMes(depois).get(edicao.pessoaId) ?? 0];
    if (limite !== null && seria > limite && seria > era) textos.push(`Seria a ${seria}ª vez de ${ctx.nome(edicao.pessoaId)} no mês (o limite é ${limite}).`);
  }
  return [...new Set(textos)].map((texto) => ({ tipo: "combinado", texto }));
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "2 mulheres e 1 homem". */
export const fraseDaComposicao = (c: { feminino: number; masculino: number }) =>
  `${contar(c.feminino, "mulher", "mulheres")} e ${contar(c.masculino, "homem", "homens")}`;
