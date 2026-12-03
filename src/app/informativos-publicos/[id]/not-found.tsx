import type { Metadata } from "next";
import { InformativoIndisponivel } from "@/components/InformativoIndisponivel";

// Prévia genérica (sem trecho, sem imagem) e fora dos buscadores: a mesma para qualquer informativo não público.
export const metadata: Metadata = { title: "Informativo não disponível", robots: { index: false, follow: false } };

export default function NaoDisponivel() {
  return <InformativoIndisponivel />;
}
