// Ordenar os passos de uma trilha SEM arrastar (RF-003): "Subir", "Descer", "Remover" e "Adicionar". Funções puras (não alteram a lista recebida),
// para serem testadas sem navegador e usadas pelo formulário.
import { MAX_PASSOS } from "@/lib/trilhas/limites";

export type PassoEditavel = { estudoId: string; observacao: string };

export function subir<T>(lista: readonly T[], indice: number): T[] {
  if (indice <= 0 || indice >= lista.length) return [...lista];
  const nova = [...lista];
  [nova[indice - 1], nova[indice]] = [nova[indice], nova[indice - 1]];
  return nova;
}

export function descer<T>(lista: readonly T[], indice: number): T[] {
  if (indice < 0 || indice >= lista.length - 1) return [...lista];
  const nova = [...lista];
  [nova[indice + 1], nova[indice]] = [nova[indice], nova[indice + 1]];
  return nova;
}

export function remover<T>(lista: readonly T[], indice: number): T[] {
  if (indice < 0 || indice >= lista.length) return [...lista];
  return lista.filter((_, i) => i !== indice);
}

/** Acrescenta no fim. Recusa (devolve a mesma lista) o estudo repetido e o que passaria do limite de passos. */
export function adicionar(lista: readonly PassoEditavel[], estudoId: string, limite: number = MAX_PASSOS): PassoEditavel[] {
  if (lista.length >= limite || lista.some((p) => p.estudoId === estudoId)) return [...lista];
  return [...lista, { estudoId, observacao: "" }];
}
