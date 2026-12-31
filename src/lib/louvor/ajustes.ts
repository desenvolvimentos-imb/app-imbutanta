// As regras do Louvor em frases (037): o que o líder muda (uma linha com o número ao lado) e o que sempre vale. Puro: sai das regras vigentes e do
// catálogo (`tipos-regra.ts`), então a frase diz o que o motor executa.
import { chaveDaRegra, NOME_DO_TERMO, type TermoDaOrdem } from "./tipos-regra";
import type { RegraDoConjunto } from "./tipos";

/** Um campo da folha que muda a regra. `nome` é o que a ação `mudarRegra` lê. */
export type CampoDeAjuste = { nome: string; rotulo: string; valor: string; opcoes: { valor: string; rotulo: string }[] };
export type LinhaDeAjuste = { codigo: string; titulo: string; valor: string; campos: CampoDeAjuste[]; /** Limite por função: pode ser tirado. */ podeTirar: boolean };

const n = (v: unknown, padrao: number) => (typeof v === "number" ? v : padrao);
export const vezesNoMesEmTexto = (q: number) => (q === 1 ? "1 vez no mês" : `${q} vezes no mês`);
const pessoas = (q: number) => (q === 1 ? "1 pessoa" : `${q} pessoas`);
const mulheresEHomens = (f: number, m: number) => `${f} ${f === 1 ? "mulher" : "mulheres"} e ${m} ${m === 1 ? "homem" : "homens"}`;
const numeros = (de: number, ate: number, rotulo: (q: number) => string, atual: number) =>
  Array.from({ length: Math.max(ate, atual) - de + 1 }, (_, i) => ({ valor: String(de + i), rotulo: rotulo(de + i) }));
const FALTAR_GENTE = (valor: string): CampoDeAjuste => ({
  nome: "classificacao", rotulo: "Se faltar gente", valor,
  opcoes: [{ valor: "preferencia", rotulo: "Pode passar disso" }, { valor: "obrigatoria", rotulo: "Deixa a vaga vazia" }],
});

/** Na ordem em que se pensa a escala: quantas vezes, as vozes, o som, as famílias. */
const ORDEM = ["limite_participacoes/pessoa", "limite_participacoes/funcao", "composicao_sexo", "prioridade_preenchimento/audio", "afinidade_familiar"];

export function linhasDeAjuste(regras: RegraDoConjunto[]): LinhaDeAjuste[] {
  return regras
    .map((r) => ({ r, ordem: ORDEM.indexOf(chaveDaRegra(r) ?? "") }))
    .filter(({ r, ordem }) => ordem >= 0 && (r.ativa || chaveDaRegra(r) !== "limite_participacoes/funcao"))
    .sort((a, b) => a.ordem - b.ordem || a.r.ordem - b.r.ordem)
    .map(({ r }) => linha(r));
}

function linha(r: RegraDoConjunto): LinhaDeAjuste {
  const p = r.parametros;
  const base = { codigo: r.codigo, podeTirar: false };
  switch (chaveDaRegra(r)) {
    case "limite_participacoes/pessoa": {
      const q = n(p.preferido, 2);
      return {
        ...base, titulo: "Cada pessoa serve até",
        valor: r.ativa ? `${vezesNoMesEmTexto(q)}${r.classificacao === "preferencia" ? "; passa se faltar gente" : ""}` : "sem limite",
        campos: [{ nome: "preferido", rotulo: "Vezes no mês", valor: String(q), opcoes: numeros(1, 5, vezesNoMesEmTexto, q) }, FALTAR_GENTE(r.classificacao)],
      };
    }
    case "limite_participacoes/funcao": {
      const q = n(p.maximo_por_mes, 1);
      return {
        ...base, podeTirar: true, titulo: `${String(p.funcao)} serve até`,
        valor: `${vezesNoMesEmTexto(q)}${r.classificacao === "preferencia" ? "; passa se faltar gente" : ""}`,
        campos: [{ nome: "maximo_por_mes", rotulo: "Vezes no mês", valor: String(q), opcoes: numeros(1, 5, vezesNoMesEmTexto, q) }, FALTAR_GENTE(r.classificacao)],
      };
    }
    case "composicao_sexo": {
      const [f, m] = [n(p.feminino, 2), n(p.masculino, 1)];
      const total = Array.isArray(p.vagas) ? p.vagas.length : f + m;
      return {
        ...base, titulo: "Ministro e vocais", valor: mulheresEHomens(f, m),
        campos: [{ nome: "feminino", rotulo: "Vozes em cada culto", valor: String(f), opcoes: Array.from({ length: total + 1 }, (_, i) => ({ valor: String(total - i), rotulo: mulheresEHomens(total - i, i) })) }],
      };
    }
    case "prioridade_preenchimento/audio": {
      const [desejado, minimo] = [n(p.desejado, 2), n(p.minimo, 1)];
      return {
        ...base, titulo: String(p.funcao),
        valor: `${pessoas(desejado)}${minimo < desejado ? `; se faltar gente, aceita ${minimo === 0 ? "nenhuma" : minimo}` : ""}`,
        campos: [
          { nome: "desejado", rotulo: "Pessoas em cada culto", valor: String(desejado), opcoes: numeros(1, 3, pessoas, desejado) },
          { nome: "minimo", rotulo: "Se faltar gente, aceita", valor: String(minimo), opcoes: numeros(0, 3, (q) => (q === 0 ? "Ninguém" : pessoas(q)), minimo) },
        ],
      };
    }
    default:
      return {
        ...base, titulo: "Famílias servem juntas, se der", valor: r.ativa ? "Sim" : "Não",
        campos: [{ nome: "ativa", rotulo: "Escalar a família no mesmo culto", valor: r.ativa ? "1" : "0", opcoes: [{ valor: "1", rotulo: "Sim, se der" }, { valor: "0", rotulo: "Não" }] }],
      };
  }
}

const lista = (itens: string[]) => (itens.length <= 1 ? itens.join("") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`);

/** O que o app segue e não tem número para mudar. */
export function oQueSempreVale(regras: RegraDoConjunto[]): string[] {
  const frases = [
    "Só entra quem marcou que está disponível e tem a função no cadastro.",
    "Quem tem a função como principal vem primeiro. A secundária só entra quando falta alguém.",
  ];
  for (const r of regras.filter((x) => x.ativa).sort((a, b) => a.ordem - b.ordem)) {
    const p = r.parametros;
    switch (chaveDaRegra(r)) {
      case "limite_participacoes/funcao": {
        const nao = Array.isArray(p.nao_ocupa_vagas) ? p.nao_ocupa_vagas.map(String) : [];
        if (r.classificacao === "obrigatoria" && nao.length > 0) frases.push(`Quem é de ${String(p.funcao)} não ocupa ${lista(nao)}.`);
        break;
      }
      case "excecao_acumulo": {
        const q = n(p.maximo_vagas_por_culto, 1);
        frases.push(`Cada pessoa faz ${q === 1 ? "uma função" : `até ${q} funções`} por culto, a não ser que haja um combinado.`);
        break;
      }
      case "dependencia_pessoas": frases.push("Quem só serve com outra pessoa nunca é escalado sem ela."); break;
      case "prioridade_preenchimento/equilibrio": frases.push("Entre duas pessoas que podem, entra quem serviu menos no mês."); break;
      case "prioridade_preenchimento/dependente_no_audio": frases.push("Quem depende de outra pessoa vai, de preferência, para o Áudio."); break;
      case "prioridade_preenchimento/ordem_de_conflito": {
        const termos = (Array.isArray(p.ordem) ? p.ordem : []).filter((t) => t !== "obrigatorias").map((t) => NOME_DO_TERMO[t as TermoDaOrdem] ?? String(t));
        frases.push(`Quando não dá para cumprir tudo, a ordem é: ${lista(termos)}.`);
        break;
      }
    }
  }
  return frases;
}
