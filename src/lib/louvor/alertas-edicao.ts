// Aviso na edição manual de uma vaga (RF-041): se a edição FAZ NASCER uma violação de um limite
// obrigatório (segunda participação de pessoa de Vocal 3 no mês; duas vagas no mesmo culto sem
// exceção de acúmulo), o app avisa e deixa continuar; o que o líder aceita vira "exceção feita pelo
// líder". Compara a conferência antes e depois da edição hipotética, com o MESMO verificador da
// conferência (a regra vive num lugar só). Dependência quebrada não gera aviso aqui: só aparece na
// conferência.
import type { DadosLouvor, VagaEscala } from "./tipos";
import { verificar } from "./verificar";
import type { AlertaLimiteRegra } from "@/lib/escalas/alertas";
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

const chave = (v: { codigo: string; data: string; pessoaId: string | null; dados: Record<string, unknown> }) =>
  `${v.codigo}|${v.data}|${v.pessoaId}|${String(v.dados.motivo ?? "")}|${String(v.dados.escalaId ?? "")}`;

/** Aplica a edição ao retrato, sem gravar nada. */
function aposAEdicao(dados: DadosLouvor, e: EdicaoDeVaga): DadosLouvor | null {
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
  const antes = new Set(verificar(dados).violacoes.map(chave));
  const ctx = criarContexto(dados);
  // Mesmo conjunto que o líder pode aceitar como exceção na conferência (limites obrigatórios e "uma função por culto").
  const regrasComAlerta = codigosAceitaveis(dados.regras);
  const alertas: AlertaLimiteRegra[] = [];
  const jaAvisados = new Set<string>();
  for (const v of verificar(depois).violacoes) {
    if (!regrasComAlerta.has(v.codigo) || v.pessoaId === null || antes.has(chave(v))) continue;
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
