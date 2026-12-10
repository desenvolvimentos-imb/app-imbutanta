// Padrão das telas de entrada (entrar, cadastrar, recuperar senha, situação da conta, erro). Em tela pequena e média: uma faixa
// com a logo e o nome da igreja no topo e, abaixo, o formulário numa folha de cantos arredondados. Em tela larga: dois painéis, a
// marca à esquerda e o formulário à direita, sem faixas vazias sem função. A mesma estrutura serve para todas as telas de entrada.
import { LogoIgreja } from "@/components/base/LogoIgreja";

export function PaginaDeEntrada({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col lg:flex-row">
      <aside className="hidden flex-col justify-center gap-4 bg-marca px-12 py-10 text-white lg:flex lg:w-2/5">
        <LogoIgreja tamanho={88} comNomeAoLado />
        <p className="font-titulo text-4xl font-extrabold">IM Butantã</p>
        <p className="max-w-sm text-lg text-sobre-marca">Escalas, informativos e estudos da Igreja Metodista no Butantã.</p>
      </aside>
      <main className="flex flex-1 flex-col">
        <div className="flex items-center gap-3 bg-marca-logo px-4 pb-10 pt-6 text-texto-sobre-logo lg:hidden">
          <LogoIgreja tamanho={64} comNomeAoLado />
          <div>
            <p className="font-titulo text-[22px] font-extrabold leading-tight">IM Butantã</p>
            <p className="text-sm font-semibold">Igreja Metodista no Butantã</p>
          </div>
        </div>
        <div className="-mt-6 flex flex-1 flex-col rounded-t-[28px] bg-fundo lg:mt-0 lg:rounded-none">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-6 has-[[data-barra-de-acao]]:max-lg:pb-28 lg:max-w-xl lg:px-10 lg:py-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
