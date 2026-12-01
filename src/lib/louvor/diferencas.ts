// Diferenças entre dois conjuntos de regras, em texto legível (006, research.md decisão 10).
//
// Serve ao histórico (versão × anterior), à publicação com "a base mudou" (edição × vigente atual) e à
// importação (arquivo × edição ou vigente). Compara por CÓDIGO. Uma regra que está na base e não está no
// novo conjunto aparece como DESATIVADA, nunca some. Cada valor é formatado pelo campo do catálogo
// ("duas", "Vocal 3", "preencher vagas principais"); nenhum JSON cru chega à tela.
import { camposVisiveis, descritorOuNulo, type CampoDeRegra } from "./tipos-regra";
import type { RegraDoConjunto } from "./tipos";

export type SituacaoDaRegra = "criada" | "alterada" | "ativada" | "desativada" | "inalterada";

export type DiferencaDeRegra = {
  codigo: string;
  titulo: string;
  situacao: SituacaoDaRegra;
  /** Ex.: "classificação: de preferência para obrigatória". */
  mudancas: string[];
  /** Preenchida quando a mudança desativa ou afrouxa uma regra obrigatória. */
  consequencia: string | null;
};

const classificacaoEmTexto = (c: string) => (c === "obrigatoria" ? "obrigatória" : "preferência");
const minusculaInicial = (t: string) => (t ? t[0].toLowerCase() + t.slice(1) : t);

function valorEmTexto(c: CampoDeRegra, valor: unknown): string {
  if (valor === undefined || valor === null) return "nenhum";
  switch (c.tipo) {
    case "sim_nao":
      return valor === true ? "sim" : "não";
    case "lista_de_vagas":
    case "lista_de_opcoes": {
      const itens = (Array.isArray(valor) ? valor : []).map((x) => c.opcoes?.find((o) => o.valor === x)?.rotulo ?? String(x));
      return itens.length > 0 ? itens.join(", ") : "nenhuma";
    }
    case "ordem_de_termos":
      return (Array.isArray(valor) ? valor : []).filter((t) => t !== "obrigatorias").join(" > ");
    default:
      return String(valor);
  }
}

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** O título da regra para a tela: o do tipo e, no limite por função, a função. */
export function tituloDaRegra(r: RegraDoConjunto): string {
  const d = descritorOuNulo(r);
  if (!d) return r.codigo;
  return d.chave === "limite_participacoes/funcao" ? `${d.titulo} (${String(r.parametros.funcao ?? "")})` : d.titulo;
}

function mudancasDeParametros(antes: RegraDoConjunto, depois: RegraDoConjunto): string[] {
  const d = descritorOuNulo(depois) ?? descritorOuNulo(antes);
  if (!d) return [];
  const campos = new Map<string, CampoDeRegra>();
  for (const c of [...camposVisiveis(d, antes.classificacao), ...camposVisiveis(d, depois.classificacao)]) campos.set(c.nome, c);
  const saida: string[] = [];
  for (const c of campos.values()) {
    const a = antes.parametros[c.nome] ?? c.padrao;
    const b = depois.parametros[c.nome] ?? c.padrao;
    // Campo escondido pela classificação nova não conta como mudança do líder.
    const visivelDepois = !c.visivelQuando || c.visivelQuando.includes(depois.classificacao);
    const visivelAntes = !c.visivelQuando || c.visivelQuando.includes(antes.classificacao);
    if (visivelAntes !== visivelDepois) continue;
    if (!igual(a, b)) saida.push(`${minusculaInicial(c.rotulo)}: de ${valorEmTexto(c, a)} para ${valorEmTexto(c, b)}`);
  }
  return saida;
}

/** Compara a regra da base com a do novo conjunto (ou `undefined` quando o novo não a traz). */
function compararRegra(antes: RegraDoConjunto | undefined, depois: RegraDoConjunto | undefined): DiferencaDeRegra {
  if (!antes && depois) {
    return { codigo: depois.codigo, titulo: tituloDaRegra(depois), situacao: "criada", consequencia: null,
      mudancas: [`nova regra (${classificacaoEmTexto(depois.classificacao)})`] };
  }
  const base = antes!;
  // Regra ausente no novo conjunto = desativada (a regra não some).
  const novo = depois ?? { ...base, ativa: false };
  const d = descritorOuNulo(base);
  const mudancas: string[] = [];
  if (base.classificacao !== novo.classificacao) {
    mudancas.push(`classificação: de ${classificacaoEmTexto(base.classificacao)} para ${classificacaoEmTexto(novo.classificacao)}`);
  }
  mudancas.push(...mudancasDeParametros(base, novo));
  if (base.ordem !== novo.ordem && depois) mudancas.push(`posição na lista: de ${base.ordem} para ${novo.ordem}`);
  if ((base.observacao ?? null) !== (novo.observacao ?? null)) {
    mudancas.push(`observação: ${base.observacao ? `de “${base.observacao}”` : "sem observação"} para ${novo.observacao ? `“${novo.observacao}”` : "sem observação"}`);
  }
  let situacao: SituacaoDaRegra = mudancas.length > 0 ? "alterada" : "inalterada";
  if (base.ativa && !novo.ativa) {
    situacao = "desativada";
    mudancas.unshift(depois ? "regra desativada" : "a regra não está no novo conjunto e foi desativada");
  } else if (!base.ativa && novo.ativa) {
    situacao = "ativada";
    mudancas.unshift("regra ativada");
  }
  const consequencia = d ? d.afrouxa(base, novo) : null;
  return { codigo: base.codigo, titulo: tituloDaRegra(novo.ativa || depois ? novo : base), situacao, mudancas, consequencia };
}

/**
 * Compara `base` com `novo`. A lista segue a ordem de exibição do novo conjunto; as regras que só a
 * base tem vêm no fim, como desativadas.
 */
export function compararConjuntos(base: RegraDoConjunto[], novo: RegraDoConjunto[]): DiferencaDeRegra[] {
  const daBase = new Map(base.map((r) => [r.codigo, r]));
  const doNovo = new Map(novo.map((r) => [r.codigo, r]));
  const ordenadas = [...novo].sort((a, b) => a.ordem - b.ordem || (a.codigo < b.codigo ? -1 : 1));
  const saida = ordenadas.map((r) => compararRegra(daBase.get(r.codigo), r));
  const sumidas = [...base].filter((r) => !doNovo.has(r.codigo)).sort((a, b) => a.ordem - b.ordem || (a.codigo < b.codigo ? -1 : 1));
  for (const r of sumidas) saida.push(compararRegra(r, undefined));
  return saida;
}

/** Quantas regras há em cada situação (para o resumo da tela). */
export function contarDiferencas(diferencas: DiferencaDeRegra[]): Record<SituacaoDaRegra, number> {
  const contagem: Record<SituacaoDaRegra, number> = { criada: 0, alterada: 0, ativada: 0, desativada: 0, inalterada: 0 };
  for (const d of diferencas) contagem[d.situacao]++;
  return contagem;
}

/** Há alguma mudança (alguma regra que não está inalterada)? */
export const haMudancas = (diferencas: DiferencaDeRegra[]) => diferencas.some((d) => d.situacao !== "inalterada");
