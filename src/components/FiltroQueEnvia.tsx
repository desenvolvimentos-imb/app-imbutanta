"use client";
// Lista de seleção dentro de um formulário de busca: escolher já envia o formulário (como os demais filtros, que aplicam na escolha).
import type { ReactNode } from "react";
import { CLASSES_CAMPO } from "@/components/estilos-campo";

export function FiltroQueEnvia({ id, nome, valor, children }: { id: string; nome: string; valor: string; children: ReactNode }) {
  return (
    <select key={valor} id={id} name={nome} defaultValue={valor} onChange={(e) => e.target.form?.requestSubmit()} className={CLASSES_CAMPO}>
      {children}
    </select>
  );
}
