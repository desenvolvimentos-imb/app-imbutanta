import { CabecalhoPublico } from "@/components/CabecalhoPublico";
import { RodapeLegal } from "@/components/RodapeLegal";

// Página pública de informativos (sem login): cabeçalho com o nome da igreja, conteúdo com largura de
// leitura para celular e o rodapé legal. Não usa o layout do grupo (publico), que é estreito e centralizado.
export default function LayoutInformativosPublicos({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CabecalhoPublico />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">{children}</main>
      <div className="px-4 pb-8">
        <RodapeLegal />
      </div>
    </>
  );
}
