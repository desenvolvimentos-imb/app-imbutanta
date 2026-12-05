// O que o menu da pessoa e as ações de cada área mostram para cada perfil.
import {
  ACOES_DA_AREA, ITENS_DO_MENU, administra, decide,
  type AcaoDaArea, type AreaComAbas, type Contexto, type ItemDoMenu, type Pendencias,
} from "./definicao";

export type ItemVisivel = ItemDoMenu & { contagem?: number };

const pode = (quem: ItemDoMenu["quem"] | AcaoDaArea["quem"], c: Contexto): boolean =>
  quem === "todos" ? true : quem === "decide" ? decide(c) : administra(c);

/** Quantos pedidos de entrada e contas novas esperam decisão (o que aparece no botão e no item do menu). */
export function pendentesDeDecisao(p: Pendencias | null): number {
  return p ? p.pedidosEntrada + p.contasNovas : 0;
}

/** Itens do menu, na ordem da definição, só os que a pessoa pode usar; "Pedidos e aprovações" leva a contagem. */
export function itensDoMenu(contexto: Contexto, pendencias: Pendencias | null): ItemVisivel[] {
  return ITENS_DO_MENU.filter((i) => pode(i.quem, contexto)).map((i) => {
    if (i.tipo === "link" && i.id === "aprovacoes") {
      const n = pendentesDeDecisao(pendencias);
      return n > 0 ? { ...i, contagem: n } : i;
    }
    return i;
  });
}

/** Ações de criar e gerenciar da área, só para quem pode (RF-014). */
export function acoesDaArea(area: AreaComAbas, contexto: Contexto): AcaoDaArea[] {
  return (ACOES_DA_AREA[area] ?? []).filter((a) => pode(a.quem, contexto));
}
