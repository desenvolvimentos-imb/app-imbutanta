import type { Metadata } from "next";
import { AvisoIndisponivel } from "@/components/AvisoIndisponivel";

// Prévia genérica (sem trecho, sem imagem) e fora dos buscadores: a mesma para qualquer aviso não público.
export const metadata: Metadata = { title: "Aviso não disponível", robots: { index: false, follow: false } };

export default function NaoDisponivel() {
  return <AvisoIndisponivel />;
}
