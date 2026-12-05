import { CabecalhoPublico } from "@/components/CabecalhoPublico";
import { PaginaPublica } from "@/components/padroes/PaginaPublica";
import { RodapeLegal } from "@/components/RodapeLegal";

// Página pública de informativos (sem login): cabeçalho com o nome da igreja, conteúdo e o rodapé legal. Não usa o layout do
// grupo (publico), que é de entrada. A largura vem do padrão PaginaPublica.
export default function LayoutInformativosPublicos({ children }: { children: React.ReactNode }) {
  return (
    <PaginaPublica largura="lista" cabecalho={<CabecalhoPublico />} rodape={<RodapeLegal />}>
      {children}
    </PaginaPublica>
  );
}
