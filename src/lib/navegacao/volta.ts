// "Voltar" para o ministério (035): as telas do culto (ordem, músicas, modelos, biblioteca) abrem tanto pela agenda quanto pelo ministério. Quando
// vêm do ministério, o endereço leva `?de=<id>`, e o Voltar e o salvar devolvem a pessoa para lá, no mesmo culto. Só o id viaja (nunca um endereço
// livre): assim o parâmetro não serve para mandar ninguém para fora do app.
const ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const SO_ID = new RegExp(`^${ID}$`, "i");
const CULTO = new RegExp(`^/cultos/(${ID})(/|$)`, "i");

export const comVolta = (href: string, ministerioId: string): string => `${href}${href.includes("?") ? "&" : "?"}de=${ministerioId}`;

/** A aba do ministério com um culto já aberto. */
export const enderecoDoCultoNoMinisterio = (ministerioId: string, cultoId: string): string => `/ministerios/${ministerioId}?culto=${cultoId}#culto-${cultoId}`;

/** O ministério de onde a pessoa veio (com o culto em que estava), ou `null`: sem o parâmetro, ou com qualquer coisa que não seja um id. */
export function enderecoDeVolta(de: string | string[] | null | undefined, caminho: string): string | null {
  if (typeof de !== "string" || !SO_ID.test(de)) return null;
  const culto = CULTO.exec(caminho)?.[1];
  return culto ? enderecoDoCultoNoMinisterio(de, culto) : `/ministerios/${de}`;
}
