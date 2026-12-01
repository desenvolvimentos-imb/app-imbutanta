// Comparação do TESTE DE REGRAS (006, História 3): o resultado da geração com as regras vigentes ao lado
// do resultado com as regras em edição, destacando o que mudou: vagas que passaram a ser preenchidas ou a
// ficar em aberto, vagas que mudaram de pessoa, participações por pessoa e limitações novas ou resolvidas.
// Puro: a ordem da saída é fixa (data, depois a ordem das vagas do modelo, depois nome), para o resultado
// ser sempre o mesmo.
import { MODELO_LOUVOR, normalizarNome } from "./modelo-escala";
import type { EscalaGerada, Flexibilizacao, LinhaRelatorio, Limitacao } from "./tipos";

/** O que cada lado do teste produziu, com o relatório de participações (inclui as escalas já existentes). */
export type ResultadoComRelatorio = {
  escalas: EscalaGerada[];
  limitacoes: Limitacao[];
  flexibilizacoes: Flexibilizacao[];
  relatorio: LinhaRelatorio[];
};

export type VagaDoTeste = { data: string; vaga: string };
export type VagaComOutraPessoa = VagaDoTeste & { antes: string; depois: string };

export type DiferencasDoTeste = {
  vagasPassaramAPreencher: VagaDoTeste[];
  vagasPassaramAFicarEmAberto: VagaDoTeste[];
  /** A vaga continua preenchida, mas por outra pessoa. */
  vagasComOutraPessoa: VagaComOutraPessoa[];
  /** Só quem mudou. */
  participacoes: { nome: string; antes: number; depois: number }[];
  limitacoesNovas: Limitacao[];
  limitacoesResolvidas: Limitacao[];
  semDiferencas: boolean;
};

const ordemDaVaga = (rotulo: string) => {
  const i = MODELO_LOUVOR.findIndex((v) => normalizarNome(v.rotulo) === normalizarNome(rotulo));
  return i === -1 ? MODELO_LOUVOR.length : i;
};

const porDataEVaga = (a: VagaDoTeste, b: VagaDoTeste) =>
  (a.data === b.data ? 0 : a.data < b.data ? -1 : 1) || ordemDaVaga(a.vaga) - ordemDaVaga(b.vaga) || (a.vaga < b.vaga ? -1 : a.vaga > b.vaga ? 1 : 0);

const chaveDaLimitacao = (l: Limitacao) => `${l.data}|${l.vaga ?? ""}|${l.regra ?? ""}|${l.codigo}|${l.motivo}`;

/** `nomeDe` traduz o identificador da pessoa em nome (a comparação mostra nomes, nunca identificadores). */
export function compararResultados(
  vigente: ResultadoComRelatorio, edicao: ResultadoComRelatorio, nomeDe: (pessoaId: string) => string,
): DiferencasDoTeste {
  const ocupantes = (r: ResultadoComRelatorio) => {
    const mapa = new Map<string, string | null>();
    for (const e of r.escalas) for (const v of e.vagas) mapa.set(`${e.data}|${v.rotulo}`, v.pessoaId);
    return mapa;
  };
  const a = ocupantes(vigente);
  const b = ocupantes(edicao);
  const preencher: VagaDoTeste[] = [];
  const abrir: VagaDoTeste[] = [];
  const trocadas: VagaComOutraPessoa[] = [];
  for (const [chave, antes] of a) {
    if (!b.has(chave)) continue;
    const depois = b.get(chave)!;
    const [data, vaga] = [chave.slice(0, 10), chave.slice(11)];
    if (antes === null && depois !== null) preencher.push({ data, vaga });
    else if (antes !== null && depois === null) abrir.push({ data, vaga });
    else if (antes !== null && depois !== null && antes !== depois) trocadas.push({ data, vaga, antes: nomeDe(antes), depois: nomeDe(depois) });
  }

  const antesDaPessoa = new Map(vigente.relatorio.map((l) => [l.pessoaId, l]));
  const participacoes = edicao.relatorio
    .map((l) => ({ nome: l.nome, antes: antesDaPessoa.get(l.pessoaId)?.participacoes ?? 0, depois: l.participacoes }))
    .filter((l) => l.antes !== l.depois)
    .sort((x, y) => (normalizarNome(x.nome) < normalizarNome(y.nome) ? -1 : normalizarNome(x.nome) > normalizarNome(y.nome) ? 1 : 0));

  const chavesAntes = new Set(vigente.limitacoes.map(chaveDaLimitacao));
  const chavesDepois = new Set(edicao.limitacoes.map(chaveDaLimitacao));
  const limitacoesNovas = edicao.limitacoes.filter((l) => !chavesAntes.has(chaveDaLimitacao(l)));
  const limitacoesResolvidas = vigente.limitacoes.filter((l) => !chavesDepois.has(chaveDaLimitacao(l)));

  preencher.sort(porDataEVaga);
  abrir.sort(porDataEVaga);
  trocadas.sort(porDataEVaga);
  return {
    vagasPassaramAPreencher: preencher,
    vagasPassaramAFicarEmAberto: abrir,
    vagasComOutraPessoa: trocadas,
    participacoes,
    limitacoesNovas,
    limitacoesResolvidas,
    semDiferencas: preencher.length + abrir.length + trocadas.length + participacoes.length
      + limitacoesNovas.length + limitacoesResolvidas.length === 0,
  };
}
