// AÇÕES PESSOAIS DO LEITOR (feature 030, T042/T049): marcar versículo e usar uma versão como padrão. Camada sem React, testada com
// banco em memória: prepara o contexto (confere a geração no servidor ANTES de gravar), registra a ação na fila local (efeito local +
// fila na mesma transação) e tenta enviar. Só roda com aceite ativo: quem chama passa `aceite`; sem ele nada toca o aparelho.
// Falha de rede NUNCA desfaz a ação: ela fica na fila e o resultado diz quantas ficaram pendentes (FR-025).
import { podePersistir, type EstadoDoAceite } from "./configuracao";
import { definirMarcacao, definirPreferencia, sincronizar, type ContextoDeAcao, type Rpc } from "./sincronizacao";
import { guardarCapitulo, lerDonoPessoal, lerPessoal, type Banco, type UnidadeGuardada } from "./armazenamento";

export const ACEITO: EstadoDoAceite = { aceito: true, motivo: "aceito" };

export type Ambiente = {
  banco: Banco;
  rpc: Rpc;
  pessoa: string;
  agora: () => number;
  novoId: () => string;
  aceite?: EstadoDoAceite;
};

export type ResultadoDaAcao = { ok: true; pendentes: number } | { ok: false; motivo: "aceite" | "armazenamento" };

const aceiteDe = (a: Ambiente) => a.aceite ?? ACEITO;

async function contexto(a: Ambiente): Promise<ContextoDeAcao | null> {
  await sincronizar({ banco: a.banco, rpc: a.rpc, pessoa: a.pessoa, aceite: aceiteDe(a) }); // confere a geração ANTES de gravar
  const dono = await lerDonoPessoal(a.banco);
  if (!dono.ok || !dono.dono || dono.dono.pessoa !== a.pessoa) return null;
  return { banco: a.banco, pessoa: a.pessoa, geracao: dono.dono.geracao, aceite: aceiteDe(a), agora: a.agora, novoId: a.novoId };
}

async function enviar(a: Ambiente): Promise<number> {
  const r = await sincronizar({ banco: a.banco, rpc: a.rpc, pessoa: a.pessoa, aceite: aceiteDe(a) });
  return r.pendentes;
}

/** Versículos marcados de UM capítulo, lidos do aparelho (já mesclado com o servidor pela última sincronização). */
export async function lerMarcadas(a: Ambiente, alvo: { versao: string; livro: string; capitulo: number }): Promise<number[]> {
  if (!podePersistir(aceiteDe(a))) return [];
  const dono = await lerDonoPessoal(a.banco);
  if (!dono.ok || !dono.dono || dono.dono.pessoa !== a.pessoa) return [];
  const l = await lerPessoal(a.banco, a.pessoa, dono.dono.geracao);
  if (!l.ok) return [];
  const prefixo = `${alvo.versao}|${alvo.livro}|${alvo.capitulo}|`;
  const numeros: number[] = [];
  for (const [chave, v] of l.dados.estado.marcacoes) if (v.marcada && chave.startsWith(prefixo)) numeros.push(Number(chave.slice(prefixo.length)));
  return numeros.sort((x, y) => x - y);
}

/** DEFINE (nunca alterna) a marcação de um versículo e tenta enviar. */
export async function marcarVersiculo(a: Ambiente, alvo: { versao: string; livro: string; capitulo: number; versiculo: number }, marcada: boolean): Promise<ResultadoDaAcao> {
  if (!podePersistir(aceiteDe(a))) return { ok: false, motivo: "aceite" };
  try {
    const ctx = await contexto(a);
    if (!ctx) return { ok: false, motivo: "armazenamento" };
    const r = await definirMarcacao(ctx, alvo, marcada);
    if (!r.ok && r.erro !== "superada") return { ok: false, motivo: "armazenamento" };
    return { ok: true, pendentes: await enviar(a) };
  } catch {
    return { ok: false, motivo: "armazenamento" };
  }
}

/** Grava a versão padrão da conta e tenta enviar. */
export async function escolherVersaoPadrao(a: Ambiente, versao: string): Promise<ResultadoDaAcao> {
  if (!podePersistir(aceiteDe(a))) return { ok: false, motivo: "aceite" };
  try {
    const ctx = await contexto(a);
    if (!ctx) return { ok: false, motivo: "armazenamento" };
    const r = await definirPreferencia(ctx, versao);
    if (!r.ok && r.erro !== "superada") return { ok: false, motivo: "armazenamento" };
    return { ok: true, pendentes: await enviar(a) };
  } catch {
    return { ok: false, motivo: "armazenamento" };
  }
}

/**
 * Guarda no aparelho o capítulo que a pessoa acabou de ler, para reabri-lo sem internet (offline privado, T044). Só com aceite (o histórico do que
 * se lê é dado sensível). Depende de o aparelho já ser desta pessoa (a sincronização que precede confere). Espaço cheio vira `quota`.
 */
export async function guardarCapituloLido(
  a: Ambiente,
  alvo: { versao: string; livro: string; capitulo: number },
  unidades: readonly UnidadeGuardada[],
): Promise<{ ok: true } | { ok: false; motivo: "aceite" | "armazenamento" | "quota" }> {
  if (!podePersistir(aceiteDe(a))) return { ok: false, motivo: "aceite" };
  try {
    const dono = await lerDonoPessoal(a.banco);
    if (!dono.ok || !dono.dono || dono.dono.pessoa !== a.pessoa) return { ok: false, motivo: "armazenamento" };
    const r = await guardarCapitulo(a.banco, a.pessoa, dono.dono.geracao, { ...alvo, unidades: unidades.map((u) => ({ ...u })) }, a.agora());
    if (r.ok) return { ok: true };
    return { ok: false, motivo: r.erro === "quota" ? "quota" : "armazenamento" };
  } catch {
    return { ok: false, motivo: "armazenamento" };
  }
}
