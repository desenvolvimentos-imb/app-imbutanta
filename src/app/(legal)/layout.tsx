// Páginas públicas (sem exigir login): Política de Privacidade e Termos de Uso.
import Link from "next/link";
import { PaginaPublica } from "@/components/padroes/PaginaPublica";

export default function LayoutLegal({ children }: { children: React.ReactNode }) {
  return (
    <PaginaPublica
      largura="leitura-lateral"
      cabecalho={
        <>
          <p className="text-lg font-semibold">IM Butantã</p>
          <Link href="/" className="min-h-11 py-2 font-medium underline">
            Voltar ao app
          </Link>
        </>
      }
    >
      {children}
    </PaginaPublica>
  );
}
