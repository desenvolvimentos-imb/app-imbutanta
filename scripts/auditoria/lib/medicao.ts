// Formato das medições gravadas em `docs/auditoria/medicoes/*.json` (contrato de medições, item 8).
// Todos os instrumentos (telas, banco, CI, tamanho) produzem `Medicao`, para o `comparar` tratar tudo
// do mesmo jeito. Só números, identificadores e nomes técnicos: nunca dado de pessoa.
import { REPETICOES_MINIMAS, resumir, type Faixa } from "./estatistica";
import type { Perfil } from "./perfil";

export type Medicao = {
  /** Identificador estável, igual na linha de base e na final. Ex.: `tela.publica.quente.lcp`. */
  id: string;
  area: string;
  unidade: string;
  /** Onde foi medido. Ex.: `local-producao`, `producao`, `repositorio`, `github`. */
  ambiente: string;
  valor: number;
  faixa?: Faixa;
  repeticoes: number;
  /** Contagem que não varia com o relógio (nº de chamadas, de arquivos). Dispensa faixa. */
  exata: boolean;
  nota?: string;
};

export type ArquivoMedicoes = { perfil: Perfil; medicoes: Medicao[] };

export type BaseDeMedicao = Pick<Medicao, "id" | "area" | "unidade" | "ambiente" | "nota">;

/**
 * Mediana e faixa de várias repetições. Recusa poucas repetições: tempo sem faixa engana. O `minimo`
 * só pode ser baixado onde há um limite real de acessos (a produção, que não deve receber dezenas de
 * visitas); nesse caso a nota registra que a amostra é pequena, para ninguém a ler como as demais.
 */
export function medicaoDeRepeticoes(base: BaseDeMedicao, valores: readonly number[], minimo: number = REPETICOES_MINIMAS): Medicao {
  if (valores.length < Math.max(1, minimo)) {
    throw new Error(`${base.id}: ${valores.length} repetição(ões); tempo e bytes exigem pelo menos ${minimo}`);
  }
  const { valor, faixa, repeticoes } = resumir(valores);
  const pequena = repeticoes < REPETICOES_MINIMAS ? `amostra pequena: ${repeticoes} repetição(ões), menos que as ${REPETICOES_MINIMAS} habituais` : undefined;
  const nota = [base.nota, pequena].filter(Boolean).join("; ");
  return { ...base, valor, faixa, repeticoes, exata: false, ...(nota ? { nota } : {}) };
}

/** Contagem exata: uma leitura basta e não há faixa. */
export function medicaoExata(base: BaseDeMedicao, valor: number): Medicao {
  return { ...base, valor, repeticoes: 1, exata: true };
}

/**
 * Junta medições novas às de um arquivo já existente: o mesmo `id` é substituído, os demais ficam.
 * Cada instrumento grava só o que mediu, e o arquivo vai crescendo sem um apagar o do outro.
 */
export function mesclarMedicoes(existentes: readonly Medicao[], novas: readonly Medicao[]): Medicao[] {
  const porId = new Map(existentes.map((m) => [m.id, m]));
  for (const m of novas) porId.set(m.id, m);
  return [...porId.values()];
}

/** Lê o JSON de medições conferindo a forma mínima, para um arquivo quebrado falhar alto e cedo. */
export function lerArquivoMedicoes(texto: string): ArquivoMedicoes {
  const dados = JSON.parse(texto) as Partial<ArquivoMedicoes>;
  if (!dados || typeof dados !== "object" || !dados.perfil || !Array.isArray(dados.medicoes)) {
    throw new Error("Arquivo de medições inválido: faltam `perfil` ou `medicoes`.");
  }
  const vistos = new Set<string>();
  for (const m of dados.medicoes) {
    if (typeof m.id !== "string" || typeof m.valor !== "number" || !Number.isFinite(m.valor)) {
      throw new Error(`Medição inválida: ${JSON.stringify(m).slice(0, 80)}`);
    }
    if (vistos.has(m.id)) throw new Error(`Medição repetida no arquivo: ${m.id}`);
    vistos.add(m.id);
  }
  return dados as ArquivoMedicoes;
}

export function textoDoArquivo(arquivo: ArquivoMedicoes): string {
  return `${JSON.stringify(arquivo, null, 2)}\n`;
}
