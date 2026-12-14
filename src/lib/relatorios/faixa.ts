// A faixa de cartões-resumo dos relatórios no computador (028, História 11): quantas colunas por largura de tela. Função pura e testada.
// Regra: em cada largura vale a MAIOR quantidade de colunas permitida que DIVIDE o total (18 cartões: 2 colunas em `md`, 3 em `lg`, 6 em `2xl`), então
// nenhuma linha fica pela metade. Se nenhuma quantidade (de 2 para cima) divide, escolhe-se a que deixa a última linha mais cheia e essa linha estica
// (os cartões crescem para ocupar o espaço): nunca há buraco. No celular (< 768 px) e na impressão a faixa não é usada: lá valem as colunas de sempre.

export type LarguraDaFaixa = "md" | "lg" | "xl" | "doisXl";
export type ColunasDaFaixa = Record<LarguraDaFaixa, number>;
export type PlanoDaFaixa = {
  /** Número de colunas em cada largura (md ≥ 768 px, lg ≥ 1024, xl ≥ 1280, 2xl ≥ 1536). */
  colunas: ColunasDaFaixa;
  /** Classes literais (o Tailwind só gera as que aparecem escritas) que vão no contêiner da faixa e valem para os cartões de cada grupo. */
  classes: string;
};

/** O máximo de colunas que cada largura comporta com o texto dos cartões legível. */
export const MAXIMO_DE_COLUNAS: ColunasDaFaixa = { md: 2, lg: 3, xl: 4, doisXl: 6 };

/** Os cartões são os filhos diretos de um `[data-grupo-da-faixa]`. A base é a largura de uma coluna descontando o espaço entre elas (`gap-3` = 0,75 rem);
 *  o `- 1px` evita que um arredondamento jogue o último cartão da linha para a seguinte, e o `grow` devolve a sobra (e estica a última linha). */
const COLUNAS_MD: Record<number, string> = {
  1: "md:[&_[data-grupo-da-faixa]>*]:basis-full",
  2: "md:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_0.75rem)/2_-_1px)]",
  3: "md:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_1.5rem)/3_-_1px)]",
  4: "md:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_2.25rem)/4_-_1px)]",
  5: "md:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3rem)/5_-_1px)]",
  6: "md:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3.75rem)/6_-_1px)]",
};
const COLUNAS_LG: Record<number, string> = {
  1: "lg:[&_[data-grupo-da-faixa]>*]:basis-full",
  2: "lg:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_0.75rem)/2_-_1px)]",
  3: "lg:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_1.5rem)/3_-_1px)]",
  4: "lg:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_2.25rem)/4_-_1px)]",
  5: "lg:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3rem)/5_-_1px)]",
  6: "lg:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3.75rem)/6_-_1px)]",
};
const COLUNAS_XL: Record<number, string> = {
  1: "xl:[&_[data-grupo-da-faixa]>*]:basis-full",
  2: "xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_0.75rem)/2_-_1px)]",
  3: "xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_1.5rem)/3_-_1px)]",
  4: "xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_2.25rem)/4_-_1px)]",
  5: "xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3rem)/5_-_1px)]",
  6: "xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3.75rem)/6_-_1px)]",
};
const COLUNAS_2XL: Record<number, string> = {
  1: "2xl:[&_[data-grupo-da-faixa]>*]:basis-full",
  2: "2xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_0.75rem)/2_-_1px)]",
  3: "2xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_1.5rem)/3_-_1px)]",
  4: "2xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_2.25rem)/4_-_1px)]",
  5: "2xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3rem)/5_-_1px)]",
  6: "2xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3.75rem)/6_-_1px)]",
};
const CRESCER = "md:[&_[data-grupo-da-faixa]>*]:min-w-0 md:[&_[data-grupo-da-faixa]>*]:grow";

/** Quantas colunas, dado o total de cartões e o máximo da largura. */
function colunasPara(total: number, maximo: number): number {
  if (!Number.isFinite(total) || total <= 1) return 1;
  const limite = Math.min(maximo, Math.floor(total));
  for (let c = limite; c >= 2; c--) if (total % c === 0) return c;
  // Nenhuma divisão exata acima de 1 coluna: a última linha vai esticar; vale a quantidade que a deixa mais cheia (em empate, a que tem mais colunas).
  let melhor = limite;
  let melhorPreenchimento = (total % limite || limite) / limite;
  for (let c = limite - 1; c >= 2; c--) {
    const preenchimento = (total % c || c) / c;
    if (preenchimento > melhorPreenchimento) {
      melhor = c;
      melhorPreenchimento = preenchimento;
    }
  }
  return melhor;
}

export function colunasDaFaixa(total: number): PlanoDaFaixa {
  const colunas: ColunasDaFaixa = {
    md: colunasPara(total, MAXIMO_DE_COLUNAS.md),
    lg: colunasPara(total, MAXIMO_DE_COLUNAS.lg),
    xl: colunasPara(total, MAXIMO_DE_COLUNAS.xl),
    doisXl: colunasPara(total, MAXIMO_DE_COLUNAS.doisXl),
  };
  const classes = [COLUNAS_MD[colunas.md], COLUNAS_LG[colunas.lg], COLUNAS_XL[colunas.xl], COLUNAS_2XL[colunas.doisXl], CRESCER].join(" ");
  return { colunas, classes };
}
