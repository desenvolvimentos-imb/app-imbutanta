import { PaginaDeEntrada } from "@/components/padroes/PaginaDeEntrada";
import { RodapeLegal } from "@/components/RodapeLegal";

// Telas sem login: entrar, cadastrar, recuperar e redefinir senha.
// Layout centralizado, pensado para celular.
export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <PaginaDeEntrada>
      {children}
      <RodapeLegal />
    </PaginaDeEntrada>
  );
}
