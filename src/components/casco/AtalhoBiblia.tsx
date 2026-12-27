"use client";
// Atalho da Bíblia (feature 030, FR-001/SC-001): o MESMO botão redondo do sino, em todo casco logado (CabecalhoApp e CascoSimples).
// Leva a `/biblia`, que qualquer pessoa logada abre, de qualquer situação de conta (`permissoes.ts`): o atalho não libera nada, só aponta.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone } from "@/components/base/Icone";
import { BIBLIA, ehBiblia } from "@/lib/auth/permissoes";

export function AtalhoBiblia() {
  const naBiblia = ehBiblia(usePathname());
  return (
    <Link
      href={BIBLIA}
      aria-current={naBiblia ? "page" : undefined}
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-borda bg-superficie text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
    >
      <Icone nome="biblia" tamanho={22} />
      <span className="sr-only">Bíblia</span>
    </Link>
  );
}
