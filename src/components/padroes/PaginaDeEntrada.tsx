// Padrão das telas de entrada (entrar, cadastrar, recuperar senha, situação da conta, erro). Em tela pequena e média: uma
// coluna centralizada com o nome da igreja no topo. Em tela larga: dois painéis, a marca à esquerda e o formulário à direita,
// sem faixas vazias sem função. A mesma estrutura serve para todas as telas de entrada.
export function PaginaDeEntrada({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-1 flex-col lg:flex-row">
      <aside className="hidden flex-col justify-center gap-3 bg-blue-900 px-12 py-10 text-white lg:flex lg:w-2/5">
        <p className="text-4xl font-bold">IM Butantã</p>
        <p className="max-w-sm text-lg text-blue-100">Escalas, informativos e estudos da Igreja Metodista no Butantã.</p>
      </aside>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-8 lg:max-w-xl lg:px-10">
        <p className="text-center text-2xl font-bold text-blue-900 lg:hidden">IM Butantã</p>
        {children}
      </main>
    </div>
  );
}
