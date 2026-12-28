// Preparar o salvamento e a criação de uma regra na versão em edição (006, História 1 e 2).
//
// Puro: recebe o que o líder digitou e devolve (a) os erros em português por campo, ou (b) a regra já
// normalizada para gravar e, quando a mudança desativa ou afrouxa uma regra OBRIGATÓRIA, a explicação
// da consequência em linguagem simples, que a tela mostra para o líder confirmar antes de gravar (RF-012).
// O banco só confere o formato geral; o conteúdo é validado aqui, pelo catálogo (research.md, decisão 2).
import { type ContextoDeValidacao, type ErroDeRegra, validarConjunto } from "./conjunto-regras";
import { CATALOGO, chaveDaRegra, descritorOuNulo, normalizarParametros, type DescritorDeRegra } from "./tipos-regra";
import type { ClassificacaoRegra, RegraDoConjunto } from "./tipos";

export type ContextoDeEdicao = ContextoDeValidacao & {
  /** O conjunto inteiro da versão em edição (para regras entre regras: uma por chave, uma por função). */
  conjunto: RegraDoConjunto[];
};

export type EntradaDeRegra = {
  classificacao: ClassificacaoRegra;
  parametros: Record<string, unknown>;
  ativa: boolean;
  observacao: string | null;
};

export type PreparoDeRegra =
  | { ok: false; erros: ErroDeRegra[] }
  | {
      ok: true;
      /** A regra como será gravada (parâmetros completos e normalizados). */
      regra: RegraDoConjunto;
      /** Consequência a confirmar (desativar/afrouxar obrigatória), ou null quando pode gravar direto. */
      confirmacaoNecessaria: string | null;
    };

const aparar = (observacao: string | null) => {
  const t = (observacao ?? "").trim();
  return t === "" ? null : t;
};

/** Os erros do conjunto que dizem respeito a esta regra (os de outras regras não bloqueiam este salvamento). */
function errosDaRegra(codigo: string, conjunto: RegraDoConjunto[], contexto: ContextoDeValidacao): ErroDeRegra[] {
  return validarConjunto(conjunto, contexto).filter((e) => e.codigo === codigo);
}

/**
 * Valida o que o líder digitou para uma regra EXISTENTE e diz se precisa de confirmação.
 * `confirmouAfrouxar` indica que o líder já viu a consequência e clicou "Entendi, alterar".
 */
export function prepararSalvamento(
  atual: RegraDoConjunto, entrada: EntradaDeRegra, contexto: ContextoDeEdicao, confirmouAfrouxar = false,
): PreparoDeRegra {
  const d = descritorOuNulo(atual);
  if (!d) {
    return { ok: false, erros: [{ codigo: atual.codigo, campo: null, mensagem: `Regra “${atual.codigo}”: o tipo da regra não é conhecido.` }] };
  }
  const erros: ErroDeRegra[] = [];
  if (atual.essencial && !entrada.ativa) {
    erros.push({
      codigo: atual.codigo, campo: "Ativa",
      mensagem: `Regra “${atual.codigo}”: esta regra é essencial e não pode ser desativada. ${d.essencial?.motivo ?? ""}`.trim(),
    });
  }
  const depois: RegraDoConjunto = {
    ...atual, classificacao: entrada.classificacao, ativa: entrada.ativa, observacao: aparar(entrada.observacao),
    parametros: normalizarParametros(d, entrada.parametros, entrada.classificacao),
  };
  const novoConjunto = contexto.conjunto.map((r) => (r.codigo === atual.codigo ? depois : r));
  // O conjunto também avisa de essencial desativada (sem o motivo); a mensagem acima já cobre isso.
  const doConjunto = errosDaRegra(atual.codigo, novoConjunto, contexto)
    .filter((e) => !(atual.essencial && !entrada.ativa && /é essencial/.test(e.mensagem)));
  erros.push(...doConjunto);
  if (erros.length > 0) return { ok: false, erros };

  const consequencia = d.afrouxa(atual, depois);
  return { ok: true, regra: depois, confirmacaoNecessaria: consequencia && !confirmouAfrouxar ? consequencia : null };
}

// ===== Regra nova (US2) =====

export type TipoDisponivel = {
  chave: DescritorDeRegra["chave"];
  titulo: string;
  explicacao: string;
  /** Falso quando o tipo não pode ter outra regra ativa agora. */
  disponivel: boolean;
  /** Quando indisponível: o que fazer (ex.: "já existe, edite a existente"). */
  motivo: string | null;
};

/** Os tipos que o líder pode escolher em "nova regra" e se cada um está disponível agora. */
export function tiposParaNovaRegra(conjunto: RegraDoConjunto[]): TipoDisponivel[] {
  return CATALOGO.filter((d) => !d.foraDaTela).map((d) => {
    const jaTem = conjunto.some((r) => r.ativa && chaveDaRegra(r) === d.chave);
    const disponivel = d.admiteVarias || !jaTem;
    return {
      chave: d.chave, titulo: d.titulo, explicacao: d.explicacao, disponivel,
      motivo: disponivel ? null : "Já existe uma regra deste tipo: edite a existente.",
    };
  });
}

export type EntradaDeRegraNova = {
  chave: string;
  classificacao: ClassificacaoRegra;
  parametros: Record<string, unknown>;
  observacao: string | null;
};

export type PreparoDeRegraNova =
  | { ok: false; erros: ErroDeRegra[] }
  | { ok: true; regra: Omit<RegraDoConjunto, "codigo" | "ordem" | "revisao">; prefixoDeCodigo: string };

/** Valida uma regra NOVA: tipo conhecido e que admita mais uma, parâmetros do tipo e observação. */
export function prepararCriacao(entrada: EntradaDeRegraNova, contexto: ContextoDeEdicao): PreparoDeRegraNova {
  const d = CATALOGO.find((x) => x.chave === entrada.chave);
  if (!d) {
    return { ok: false, erros: [{
      codigo: null, campo: "Tipo",
      mensagem: "Este tipo de regra não é conhecido. Um tipo novo de regra exige desenvolvimento do aplicativo e não pode ser criado por aqui.",
    }] };
  }
  const disponivel = tiposParaNovaRegra(contexto.conjunto).find((t) => t.chave === d.chave);
  if (!disponivel) {
    return { ok: false, erros: [{ codigo: null, campo: "Tipo", mensagem: `${d.titulo}: este tipo não muda a geração e não pode ser criado.` }] };
  }
  if (!disponivel.disponivel) {
    return { ok: false, erros: [{ codigo: null, campo: "Tipo", mensagem: `${d.titulo}: já existe uma regra deste tipo. Edite a existente.` }] };
  }
  const parametros = normalizarParametros(d, entrada.parametros, entrada.classificacao);
  const regra = {
    tipo: d.tipo, classificacao: entrada.classificacao, parametros, ativa: true, essencial: false, observacao: aparar(entrada.observacao),
  };
  // Valida com um código provisório (o definitivo é gerado pelo banco).
  const provisoria: RegraDoConjunto = { ...regra, codigo: `${d.prefixoDeCodigo}_novo`, ordem: 999, revisao: 0 };
  const erros = errosDaRegra(provisoria.codigo, [...contexto.conjunto, provisoria], contexto).map((e) => ({
    ...e, mensagem: e.mensagem.replace(`Regra “${provisoria.codigo}”`, `Regra nova (${d.titulo})`),
  }));
  return erros.length > 0 ? { ok: false, erros } : { ok: true, regra, prefixoDeCodigo: d.prefixoDeCodigo };
}
