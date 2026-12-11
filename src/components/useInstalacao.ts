"use client";
// Ganchos do guia de instalação (feature 025): a detecção e o estado do aparelho, lidos só no navegador (no servidor valem `null` e o estado vazio, então o primeiro
// desenho é igual no servidor e no cliente e depois a tela se ajusta).
import { useMemo, useSyncExternalStore } from "react";
import { detectarNoNavegador, type Deteccao } from "@/lib/instalacao/detectar";
import { interpretarEstado, inscreverEstado, lerBrutoLocal, type EstadoInstalacao } from "@/lib/instalacao/estado";

let cache: Deteccao | null = null;
const naoAssinar = () => () => {};

/** O aparelho detectado (calculado uma vez por abertura da página); `null` até o navegador assumir. */
export function useDeteccao(): Deteccao | null {
  return useSyncExternalStore(
    naoAssinar,
    () => (cache ??= detectarNoNavegador()),
    () => null,
  );
}

export function useEstadoInstalacao(): EstadoInstalacao {
  const bruto = useSyncExternalStore(inscreverEstado, lerBrutoLocal, () => null);
  return useMemo(() => interpretarEstado(bruto), [bruto]);
}
