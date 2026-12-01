// Aviso na edição manual de uma vaga (RF-041): se a edição FAZ NASCER uma violação de um limite
// obrigatório (segunda participação de pessoa de Vocal 3 no mês; duas vagas no mesmo culto sem
// exceção de acúmulo), o app avisa e deixa continuar; o que o líder aceita vira "exceção feita pelo
// líder". Compara a conferência antes e depois da edição hipotética, com o MESMO verificador da
// conferência (a regra vive num lugar só). Dependência quebrada não gera aviso aqui: só aparece na
// conferência.
import type { DadosLouvor, VagaEscala } from "./tipos";
import { verificar } from "./verificar";
import { criarContexto } from "./contexto";

export type EdicaoDeVaga = {
  escalaId: string;
  /** Vaga que está sendo alterada; `null` quando é uma vaga nova. */
  vagaId: string | null;
  funcaoId: string;
  rotulo: string;
  pessoaId: string | null;
};

export type AvisoLimiteRegra = {
  tipo: "limite_regra";
  regra: "vocal3_complementar" | "uma_funcao_por_culto";
  pessoaId: string;
  pessoa: string;
};

const REGRAS_COM_AVISO = new Set(["vocal3_complementar", "uma_funcao_por_culto"]);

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

export function avisosDeEdicao(dados: DadosLouvor, edicao: EdicaoDeVaga): AvisoLimiteRegra[] {
  const depois = aposAEdicao(dados, edicao);
  if (!depois) return [];
  const antes = new Set(verificar(dados).violacoes.map(chave));
  const ctx = criarContexto(dados);
  const avisos: AvisoLimiteRegra[] = [];
  const jaAvisados = new Set<string>();
  for (const v of verificar(depois).violacoes) {
    if (!REGRAS_COM_AVISO.has(v.codigo) || v.pessoaId === null || antes.has(chave(v))) continue;
    const k = `${v.codigo}|${v.pessoaId}`;
    if (jaAvisados.has(k)) continue;
    jaAvisados.add(k);
    avisos.push({ tipo: "limite_regra", regra: v.codigo as AvisoLimiteRegra["regra"], pessoaId: v.pessoaId, pessoa: ctx.nome(v.pessoaId) });
  }
  return avisos;
}
