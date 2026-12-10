"use client";
// Mantém a largura de um botão enquanto ele envia (funcionalidade 023, RF-019): o texto "Enviando..." pode ser maior ou menor que o
// original, e o botão não pode mexer a tela. Em repouso, um observador de tamanho guarda a largura do botão; durante o envio ela vira
// `min-width`. Sem duplicar texto no DOM (os testes e o leitor de tela veem só o texto atual). `aoMontar` vai no `ref` do botão (ref de callback).
import { useEffect, useState, type CSSProperties } from "react";

export function useLarguraEstavel<T extends HTMLElement>(pendente: boolean): { aoMontar: (no: T | null) => void; style: CSSProperties | undefined } {
  const [no, setNo] = useState<T | null>(null);
  const [largura, setLargura] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (!no || pendente) return;
    const observador = new ResizeObserver(() => setLargura(no.offsetWidth));
    observador.observe(no); // a primeira leitura chega logo após observar
    return () => observador.disconnect();
  }, [no, pendente]);
  return { aoMontar: setNo, style: pendente && largura ? { minWidth: largura } : undefined };
}
