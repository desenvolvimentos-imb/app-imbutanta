// Adaptador de CAMPO DE PROSA (feature 030, T027, FR-012): desenha um texto simples (título, resumo, local, observação, motivo...)
// com as referências bíblicas como link, usando o catálogo das versões publicadas. Sem "use client" e sem hooks: serve a
// renderizadores de servidor e de cliente. Sem versão publicada, devolve o texto exatamente como veio.
// USO: só onde o texto NÃO está dentro de link, botão ou rótulo (nunca aninhar link). Em cartão que é um link inteiro, o texto
// fica simples e a pendência é registrada em `cobertura-textos.ts`. Não use em campo estruturado (email, telefone, URL, data...).
import type { ReactNode } from "react";
import { TextoComReferencias } from "@/components/biblia/TextoComReferencias";
import type { Catalogo } from "@/lib/biblia/catalogo";
import { catalogoPublicado } from "@/lib/biblia/publicado";

export function TextoCampo({ texto, catalogo = catalogoPublicado() }: { texto: string; catalogo?: Catalogo }): ReactNode {
  return <TextoComReferencias texto={texto} catalogo={catalogo} />;
}
