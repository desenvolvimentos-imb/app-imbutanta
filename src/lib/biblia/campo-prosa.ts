// CAMPO DE PROSA COM "INCLUIR REFERÊNCIA" (feature 030, T035, FR-010/012): regras puras que ligam o seletor (`IncluirReferencia`) a
// um campo de texto do navegador. Guardam a última seleção (o clique no botão tira o foco do campo), acompanham as anotações quando o
// texto muda, aplicam a inclusão sem perder as anotações e devolvem foco e cursor. Sem React e sem DOM real: o campo entra por uma
// interface mínima, então tudo é testável em Node com campos de mentira (fixtures fictícias).
import { deslocarAnotacoes } from "./anotacoes";
import type { ResultadoInclusao } from "./inclusao";
import type { Anotacao } from "./validacao";

export type InclusaoConfirmada = Extract<ResultadoInclusao, { ok: true }>;

/** Opt-in explícito: só `tipo="prosa"` ganha o botão. Senha, email, telefone, URL, data, número, código, busca e arquivo nunca. */
export const permiteReferencia = (tipo: string | undefined): boolean => tipo === "prosa";

/** O mínimo que o código precisa de um `<input>`/`<textarea>`. */
export type CampoEditavel = {
  value: string;
  selectionStart: number | null;
  selectionEnd: number | null;
  focus(): void;
  setSelectionRange(inicio: number, fim: number): void;
};

export type EstadoDoCampo = {
  texto: string;
  /** Última seleção conhecida (UTF-16); cursor simples = início igual ao fim. */
  inicio: number;
  fim: number;
  anotacoes: Anotacao[];
};

export const estadoInicial = (texto: string, anotacoes: readonly Anotacao[] = []): EstadoDoCampo => ({
  texto,
  inicio: texto.length,
  fim: texto.length,
  anotacoes: [...anotacoes],
});

/** Lê texto e seleção do campo. Se o texto mudou, desloca as anotações (alteração antes do trecho desloca; no trecho remove). */
export function lerDoCampo(anterior: EstadoDoCampo, campo: CampoEditavel): EstadoDoCampo {
  const texto = campo.value;
  const limitar = (n: number | null) => Math.min(Math.max(n ?? texto.length, 0), texto.length);
  const inicio = limitar(campo.selectionStart);
  const fim = Math.max(inicio, limitar(campo.selectionEnd));
  const anotacoes = texto === anterior.texto ? anterior.anotacoes : deslocarAnotacoes(anterior.texto, texto, anterior.anotacoes);
  return { texto, inicio, fim, anotacoes };
}

/** Aplica a inclusão confirmada: grava o valor (por `definirValor`, que deve avisar o React), devolve o foco e posiciona o cursor depois do rótulo. */
export function aplicarInclusao(campo: CampoEditavel, r: InclusaoConfirmada, definirValor: (valor: string) => void): EstadoDoCampo {
  definirValor(r.texto);
  campo.focus();
  campo.setSelectionRange(r.cursor, r.cursor);
  return { texto: r.texto, inicio: r.cursor, fim: r.cursor, anotacoes: r.anotacoes };
}

/** Cancelar/Esc: o foco volta ao campo e a seleção de antes do botão é restaurada. */
export function restaurarSelecao(campo: CampoEditavel, estado: EstadoDoCampo): void {
  campo.focus();
  campo.setSelectionRange(Math.min(estado.inicio, campo.value.length), Math.min(estado.fim, campo.value.length));
}

/** Transporte das anotações no formulário: vazio quando não há nenhuma (o campo se comporta como antes). */
export const serializarAnotacoes = (anotacoes: readonly Anotacao[]): string => (anotacoes.length ? JSON.stringify(anotacoes) : "");
