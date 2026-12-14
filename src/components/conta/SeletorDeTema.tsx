"use client";
// Escolha do tema do app (028): Claro (padrão), Escuro ou Automático (segue o aparelho). É escolha de formulário (radio), não filtro.
// Fica guardada SÓ neste aparelho (localStorage) e vale na hora, sem recarregar. O primeiro quadro de cada tela vem do script do
// <head> (src/lib/tema/script.ts); `AplicarTema` mantém o Automático acompanhando o aparelho.
import { useSyncExternalStore } from "react";
import { Opcao } from "@/components/base/Opcao";
import { aplicarTemaGuardado, EVENTO_DO_TEMA } from "@/components/AplicarTema";
import { CHAVE_DO_TEMA, ESCOLHAS, lerEscolha, type Escolha } from "@/lib/tema/escolha";

function assinar(aoMudar: () => void) {
  window.addEventListener(EVENTO_DO_TEMA, aoMudar);
  window.addEventListener("storage", aoMudar);
  return () => {
    window.removeEventListener(EVENTO_DO_TEMA, aoMudar);
    window.removeEventListener("storage", aoMudar);
  };
}

function escolhaGuardada(): Escolha {
  try {
    return lerEscolha(localStorage.getItem(CHAVE_DO_TEMA));
  } catch {
    return "claro";
  }
}

export function SeletorDeTema() {
  // No servidor (e na hidratação) vale Claro; no navegador, o que estiver guardado.
  const atual = useSyncExternalStore(assinar, escolhaGuardada, () => "claro" as Escolha);

  function escolher(nova: Escolha) {
    try {
      localStorage.setItem(CHAVE_DO_TEMA, nova);
    } catch {
      // Sem armazenamento (navegação privativa restrita): o tema vale até recarregar.
    }
    aplicarTemaGuardado();
    window.dispatchEvent(new Event(EVENTO_DO_TEMA));
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">Aparência do app</legend>
      {ESCOLHAS.map(({ valor, rotulo }) => (
        <Opcao key={valor} tipo="radio" name="tema" value={valor} rotulo={rotulo} checked={atual === valor} onChange={() => escolher(valor)} />
      ))}
    </fieldset>
  );
}
