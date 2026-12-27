// A aba Cultos do ministério (035): o que cabe a ele em cada culto e em que pé está. Regras PURAS de tela; o que chega aqui já foi decidido pelo
// banco (`cultos_do_ministerio`), inclusive o que a pessoa pode editar.
import { comVolta } from "@/lib/navegacao/volta";

export type CultoDoMinisterio = {
  ocorrencia_id: string;
  titulo: string;
  data: string;
  hora_inicio: string | null;
  cancelado: boolean;
  pode_ver: boolean;
  nao_serve: boolean;
  escala: { id: string; situacao: "rascunho" | "publicada"; pessoas: number; vagas_abertas: number; sem_resposta: number } | null;
  /** Só para o ministério que monta a ordem. */
  folha: {
    edito: boolean;
    momentos: number;
    pregador: string | null;
    tema: string | null;
    equipes: { nome: string; sem_escala: boolean; vagas_vazias: number }[];
    outras_equipes: number;
  } | null;
  /** Só para o ministério que cuida das músicas. */
  musicas: { edito: boolean; quantas: number; ministros: string[] } | null;
};

export type ItemDoCulto = {
  id: "ordem" | "pregacao" | "musicas" | "escala" | "equipes";
  titulo: string;
  apoio?: string;
  situacao: { texto: string; tom: "atencao" | "sucesso" | "discreta" };
  /** Presente quando ainda há o que fazer: a palavra que entra no resumo do culto fechado. */
  falta?: string;
  /** Nulo: a pessoa vê a situação, sem ação. */
  href: string | null;
};

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "a", "a e b", "a, b e c". */
export const juntar = (partes: readonly string[]): string =>
  partes.length < 2 ? (partes[0] ?? "") : `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}`;

function itemDaEscala(c: CultoDoMinisterio, ministerioId: string, gere: boolean): ItemDoCulto {
  const base = { id: "escala" as const, titulo: "Escala" };
  if (!c.escala) {
    if (c.nao_serve) return { ...base, situacao: { texto: "Não serve neste culto", tom: "discreta" }, href: null };
    if (!gere) return { ...base, situacao: { texto: "Ainda não publicada", tom: "discreta" }, href: null };
    if (!c.hora_inicio) return { ...base, apoio: "Falta o horário do culto na agenda.", situacao: { texto: "Falta criar", tom: "atencao" }, falta: "escala", href: null };
    return { ...base, situacao: { texto: "Falta criar", tom: "atencao" }, falta: "escala", href: `/ministerios/${ministerioId}/escalas/nova?culto=${c.ocorrencia_id}` };
  }
  const { id, situacao, pessoas, vagas_abertas, sem_resposta } = c.escala;
  const comum = { ...base, apoio: contar(pessoas, "pessoa", "pessoas"), href: `/ministerios/${ministerioId}/escalas/${id}` };
  if (!gere) return { ...comum, situacao: { texto: "Publicada", tom: "sucesso" } };
  if (situacao === "rascunho") return { ...comum, situacao: { texto: "Falta publicar", tom: "atencao" }, falta: "escala" };
  if (vagas_abertas > 0) return { ...comum, situacao: { texto: contar(vagas_abertas, "vaga aberta", "vagas abertas"), tom: "atencao" }, falta: "escala" };
  if (sem_resposta > 0) return { ...comum, situacao: { texto: `${sem_resposta} sem resposta`, tom: "discreta" } };
  return { ...comum, situacao: { texto: "Completa", tom: "sucesso" } };
}

/** Os itens de um culto para o ministério, na ordem em que se trabalha. Culto cancelado não tem pendência; só a escala, se houver, fica ao alcance. */
export function itensDoCulto(c: CultoDoMinisterio, { ministerioId, serve, gere }: { ministerioId: string; serve: boolean; gere: boolean }): ItemDoCulto[] {
  if (c.cancelado) {
    if (!c.escala) return [];
    const texto = c.escala.situacao === "rascunho" ? "Rascunho" : "Publicada";
    return [{ id: "escala", titulo: "Escala", apoio: contar(c.escala.pessoas, "pessoa", "pessoas"), situacao: { texto, tom: "discreta" }, href: `/ministerios/${ministerioId}/escalas/${c.escala.id}` }];
  }
  const itens: ItemDoCulto[] = [];
  const culto = `/cultos/${c.ocorrencia_id}`;
  if (c.folha) {
    const { edito, momentos, pregador, tema, equipes, outras_equipes } = c.folha;
    const montar = edito ? comVolta(`${culto}/montar`, ministerioId) : null;
    itens.push(
      momentos > 0
        ? { id: "ordem", titulo: "Ordem do culto", apoio: contar(momentos, "momento", "momentos"), situacao: { texto: "Montada", tom: "sucesso" }, href: montar }
        : { id: "ordem", titulo: "Ordem do culto", situacao: { texto: "Falta montar", tom: "atencao" }, falta: "ordem", href: montar },
      pregador
        ? { id: "pregacao", titulo: "Pregação", apoio: [pregador, tema].filter(Boolean).join(" · "), situacao: { texto: "Definida", tom: "sucesso" }, href: montar }
        : { id: "pregacao", titulo: "Pregação", situacao: { texto: "Falta definir", tom: "atencao" }, falta: "pregação", href: montar },
    );
    if (serve || c.escala) itens.push(itemDaEscala(c, ministerioId, gere));
    if (outras_equipes > 0)
      itens.push({
        id: "equipes", titulo: "Outras equipes",
        apoio: equipes.map((e) => `${e.nome}: ${e.sem_escala ? "sem escala" : contar(e.vagas_vazias, "vaga aberta", "vagas abertas")}`).join("; ") || undefined,
        situacao: equipes.length ? { texto: contar(equipes.length, "pendente", "pendentes"), tom: "discreta" } : { texto: "Completas", tom: "sucesso" },
        href: c.pode_ver ? `${comVolta(culto, ministerioId)}#titulo-equipes` : null,
      });
  }
  if (c.musicas) {
    const { edito, quantas, ministros } = c.musicas;
    const href = edito ? comVolta(`${culto}/musicas`, ministerioId) : null;
    itens.push(
      quantas > 0
        ? { id: "musicas", titulo: "Músicas", apoio: contar(quantas, "música", "músicas"), situacao: { texto: "Escolhidas", tom: "sucesso" }, href }
        : { id: "musicas", titulo: "Músicas", apoio: ministros.length ? `Quem escolhe: ${juntar(ministros)}` : undefined, situacao: { texto: "Falta escolher", tom: "atencao" }, falta: "músicas", href },
    );
  }
  if (!c.folha && (serve || c.escala)) itens.push(itemDaEscala(c, ministerioId, gere));
  return itens;
}

/** O resumo do culto fechado: "Falta: ordem, pregação e escala"; sem nada a fazer, o que ainda não terminou ("Outras equipes: 2 pendentes"); ou "Tudo
 * pronto", só quando está mesmo. Nulo no culto cancelado. */
export function resumoDoCulto(itens: readonly ItemDoCulto[], cancelado = false): { texto: string; tom: ItemDoCulto["situacao"]["tom"] } | null {
  if (cancelado || itens.length === 0) return null;
  const faltas = itens.flatMap((i) => (i.falta ? [i.falta] : []));
  if (faltas.length) return { texto: `Falta: ${juntar(faltas)}`, tom: "atencao" };
  const aberto = itens.find((i) => i.situacao.tom !== "sucesso");
  if (aberto) return { texto: `${aberto.titulo}: ${aberto.situacao.texto.toLowerCase()}`, tom: "discreta" };
  return { texto: "Tudo pronto", tom: "sucesso" };
}
