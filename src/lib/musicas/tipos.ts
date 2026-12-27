// Repertório de músicas (033): tipos e regras puras. Sem letra nem cifra, por direito autoral (docs/folha-de-culto.md).
import { normalizarNome } from "@/lib/louvor/modelo-escala";

export const MAX_MUSICAS_NO_CULTO = 30;
export const LIMITES_MUSICA = { titulo: 120, autor: 120, link: 500, observacao: 200 } as const;

const NOTAS = ["C", "C#", "Db", "D", "D#", "Eb", "E", "F", "F#", "Gb", "G", "G#", "Ab", "A", "A#", "Bb", "B"];
export const TONS: readonly string[] = [...NOTAS, ...NOTAS.map((n) => `${n}m`)];

export type Musica = { id: string; titulo: string; autor: string; tom: string; link: string; arquivada: boolean };
export type MusicaDaBiblioteca = Musica & { ultima: string | null; proxima: string | null; vezes: number };
export type Biblioteca = { cuido: boolean; total: number; itens: MusicaDaBiblioteca[] };
export type UsoDaMusica = { ocorrencia_id: string; titulo: string; data: string; tom: string; pode_ver: boolean };
export type DetalheDaMusica = Musica & { cuido: boolean; usos: UsoDaMusica[] };

export type MusicaDoCulto = { id: string; musica_id: string; titulo: string; autor: string; link: string; tom_original: string; tom: string; observacao: string; momento_id: string | null };
export type MusicasDoCulto = { versao: number; escolho: boolean; itens: MusicaDoCulto[] };

/** O tom em que se canta neste culto: o escolhido ou, sem escolha, o da biblioteca. */
export const tomNoCulto = (m: Pick<MusicaDoCulto, "tom" | "tom_original">) => m.tom || m.tom_original;

/** Vazio ou endereço http(s) sem espaços. Espelha o `check` da tabela. */
export const linkDeMusicaValido = (link: string) => link === "" || (link.length <= LIMITES_MUSICA.link && /^https?:\/\/\S+$/.test(link));

/** Busca por título ou autor, sem diferenciar acento nem maiúscula. */
export function buscarMusicas<T extends { titulo: string; autor: string }>(lista: readonly T[], busca: string): T[] {
  const alvo = normalizarNome(busca);
  return alvo ? lista.filter((m) => normalizarNome(`${m.titulo} ${m.autor}`).includes(alvo)) : [...lista];
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
/** "3 vezes em 12 meses" ou "Ainda não usada". */
export const textoDoUso = (m: Pick<MusicaDaBiblioteca, "ultima" | "vezes">) => (m.ultima ? `${plural(m.vezes, "vez", "vezes")} em 12 meses` : "Ainda não usada");
