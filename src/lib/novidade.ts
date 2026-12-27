// "Novo" some depois que a pessoa abre o aviso ou o estudo (035). O app promete não registrar quem leu o quê (008 RF-024, 010 RF-044), então o que
// já foi aberto fica SÓ neste aparelho (localStorage): nada vai ao servidor, e em outro aparelho o selo continua até sete dias depois de publicado.
export const CHAVE_ABERTOS = "itens-abertos";
export const EVENTO_ABERTOS = "itens-abertos-mudou";
/** O selo dura sete dias; depois disso, guardar o item não serve para nada. */
const DIAS = 8;
const UM_DIA = 86_400_000;

/** Item aberto → quando (ms). Qualquer coisa inesperada no aparelho vale como "nada aberto". */
export function lerAbertos(guardado: string | null): Record<string, number> {
  try {
    const lido: unknown = JSON.parse(guardado ?? "{}");
    if (typeof lido !== "object" || lido === null || Array.isArray(lido)) return {};
    return Object.fromEntries(Object.entries(lido).filter((e): e is [string, number] => typeof e[1] === "number"));
  } catch {
    return {};
  }
}

/** Acrescenta o item e tira os antigos. */
export function comAberto(abertos: Record<string, number>, id: string, agora: number): Record<string, number> {
  return { ...Object.fromEntries(Object.entries(abertos).filter(([, quando]) => agora - quando < DIAS * UM_DIA)), [id]: agora };
}
