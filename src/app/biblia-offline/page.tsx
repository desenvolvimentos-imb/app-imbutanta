import type { Metadata } from "next";
import Link from "next/link";
import { BibliaSemInternet } from "@/components/biblia/BibliaSemInternet";
import { PaginaPublica } from "@/components/padroes/PaginaPublica";

export const metadata: Metadata = { title: "Bíblia sem internet", robots: { index: false, follow: false } };

// Tela NEUTRA (sem dado de ninguém) que o service worker mostra quando a Bíblia é aberta sem internet (feature 030, T044). Por isso é pública e
// estática: não lê sessão, não traz texto bíblico nem nome de pessoa. O que aparece vem do aparelho (capítulos já lidos por quem aceitou o aviso),
// lido no navegador. A saída da conta apaga esse conteúdo do aparelho.
export default function PaginaBibliaOffline() {
  return (
    <PaginaPublica
      largura="leitura"
      cabecalho={
        <>
          <p className="text-lg font-semibold">IM Butantã</p>
          <Link href="/biblia" className="min-h-11 py-2 font-medium underline">
            Tentar abrir a Bíblia
          </Link>
        </>
      }
    >
      <h1 className="text-[28px] leading-tight">Bíblia sem internet</h1>
      <BibliaSemInternet />
    </PaginaPublica>
  );
}
