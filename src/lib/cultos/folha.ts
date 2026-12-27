// A folha do culto (032 a 034): tipos (espelham o retorno das funções do banco) e regras puras de tela. Quem vê e quem grava é decidido no banco.

export const MAX_MOMENTOS = 40;
export const LIMITES_FOLHA = { titulo: 80, nome: 80, observacao: 300, tema: 120, textoBase: 120, serie: 80, nomeModelo: 60, duracao: 240 } as const;

export type Momento = { id: string; titulo: string; duracao_min: number | null; responsavel_id: string | null; responsavel: string; observacao: string };
export type Pregacao = { pregador_id: string | null; pregador: string; tema: string; texto_base: string; serie: string };
export type Folha = { versao: number; pregacao: Pregacao; momentos: Momento[] };

export type ItemDeModelo = { titulo: string; duracao_min: number | null; observacao: string };
export type ModeloDeCulto = { id: string; nome: string; itens: ItemDeModelo[] };
export type PessoaDaFolha = { id: string; nome: string };
export type ApoioDaFolha = { pessoas: PessoaDaFolha[]; modelos: ModeloDeCulto[]; anteriores: { id: string; titulo: string; data: string; itens: ItemDeModelo[] }[] };

export type SituacaoDoAviso = { situacao: "vazia" | "nova" | "mudou" | "avisada" | "encerrada"; avisada_em: string | null };

/** O momento como a tela o edita: textos e números ainda como digitados. `chave` só existe na tela. */
export type MomentoEditavel = { chave: string; id: string | null; titulo: string; duracao: string; responsavelId: string; responsavelNome: string; observacao: string };

export type MomentoParaSalvar = { id: string | null; titulo: string; duracao_min: number | null; responsavel_id: string | null; responsavel_nome: string; observacao: string };

let contador = 0;
export const novaChave = () => `n${++contador}`;

export const momentoVazio = (): MomentoEditavel => ({ chave: novaChave(), id: null, titulo: "", duracao: "", responsavelId: "", responsavelNome: "", observacao: "" });

export const editavelDoMomento = (m: Momento): MomentoEditavel => ({
  chave: m.id, id: m.id, titulo: m.titulo, duracao: m.duracao_min ? String(m.duracao_min) : "",
  responsavelId: m.responsavel_id ?? "", responsavelNome: m.responsavel_id ? "" : m.responsavel, observacao: m.observacao,
});

export const editavelDoItem = (i: ItemDeModelo): MomentoEditavel => ({ ...momentoVazio(), titulo: i.titulo, duracao: i.duracao_min ? String(i.duracao_min) : "", observacao: i.observacao });

/** Confere e converte os momentos digitados. Linha totalmente vazia é ignorada; a primeira com problema devolve a mensagem. */
export function lerMomentos(lista: readonly MomentoEditavel[]): { ok: true; momentos: MomentoParaSalvar[] } | { ok: false; erro: string } {
  const momentos: MomentoParaSalvar[] = [];
  for (const [i, m] of lista.entries()) {
    const titulo = m.titulo.trim();
    const duracao = m.duracao.trim();
    if (!titulo && !duracao && !m.responsavelId && !m.responsavelNome.trim() && !m.observacao.trim()) continue;
    if (titulo.length < 2 || titulo.length > LIMITES_FOLHA.titulo) return { ok: false, erro: `Momento ${i + 1}: escreva um nome de 2 a ${LIMITES_FOLHA.titulo} caracteres.` };
    const minutos = duracao ? Number(duracao) : null;
    if (minutos !== null && (!Number.isInteger(minutos) || minutos < 1 || minutos > LIMITES_FOLHA.duracao)) return { ok: false, erro: `Momento ${i + 1} (${titulo}): a duração vai de 1 a ${LIMITES_FOLHA.duracao} minutos.` };
    momentos.push({
      id: m.id, titulo, duracao_min: minutos, responsavel_id: m.responsavelId || null,
      responsavel_nome: m.responsavelId ? "" : m.responsavelNome.trim().slice(0, LIMITES_FOLHA.nome), observacao: m.observacao.trim().slice(0, LIMITES_FOLHA.observacao),
    });
  }
  if (momentos.length > MAX_MOMENTOS) return { ok: false, erro: `A ordem pode ter até ${MAX_MOMENTOS} momentos.` };
  return { ok: true, momentos };
}

/** Troca o item de lugar com o vizinho; fora dos limites, devolve a mesma lista. */
export function moverNaLista<T>(lista: readonly T[], indice: number, passo: -1 | 1): T[] {
  const destino = indice + passo;
  const nova = [...lista];
  if (destino < 0 || destino >= nova.length) return nova;
  [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
  return nova;
}

/** Hora prevista de cada momento ("19:20"). Só existe enquanto todos os anteriores têm duração: depois de um sem duração, não se inventa horário. */
export function horariosDosMomentos(horaInicio: string | null, momentos: readonly { duracao_min: number | null }[]): (string | null)[] {
  if (!horaInicio) return momentos.map(() => null);
  const [h, m] = horaInicio.split(":").map(Number);
  let minutos: number | null = h * 60 + m;
  return momentos.map((momento) => {
    if (minutos === null) return null;
    const agora = minutos % 1440;
    minutos = momento.duracao_min ? minutos + momento.duracao_min : null;
    return `${String(Math.floor(agora / 60)).padStart(2, "0")}:${String(agora % 60).padStart(2, "0")}`;
  });
}

/** "45 min", "1h", "1h30". */
export function textoDaDuracao(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const resto = minutos % 60;
  return `${Math.floor(minutos / 60)}h${resto ? String(resto).padStart(2, "0") : ""}`;
}

export const duracaoTotal = (momentos: readonly { duracao_min: number | null }[]) => momentos.reduce((s, m) => s + (m.duracao_min ?? 0), 0);

export const temPregacao = (p: Pregacao) => Boolean(p.pregador || p.tema || p.texto_base || p.serie);
