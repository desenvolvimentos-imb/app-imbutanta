// Envoltório para tabelas e grades de trabalho (disponibilidade, escalas do Louvor, relatórios, usuários, aprovações).
//  - Tela pequena: a apresentação de sempre (rola de lado dentro do próprio contêiner, nunca a página).
//  - Tela larga: o contêiner ganha rolagem própria com altura máxima, e o cabeçalho (`thead th`) e, se pedido, a primeira
//    coluna ficam fixos. Rolagem própria (em vez de `sticky` relativo à página) porque `sticky` quebra com ancestrais que
//    rolam e não depende de medir o cabeçalho fixo da tela. A tabela filha deve ter <caption>, <th scope="col"> e <th scope="row">.
type Props = { children: React.ReactNode; primeiraColunaFixa?: boolean; rotulo?: string; className?: string };

export function TabelaDeTrabalho({ children, primeiraColunaFixa = false, rotulo, className = "" }: Props) {
  const fixaColuna = primeiraColunaFixa
    ? " lg:[&_tbody_th]:sticky lg:[&_tbody_th]:left-0 lg:[&_tbody_th]:z-[5] lg:[&_tbody_th]:bg-superficie lg:[&_thead_th:first-child]:left-0 lg:[&_thead_th:first-child]:z-20"
    : "";
  return (
    <div
      role="region"
      aria-label={rotulo}
      tabIndex={0}
      className={`max-w-full overflow-x-auto rounded-destaque border border-borda bg-superficie focus:outline-3 focus:outline-offset-2 focus:outline-marca lg:max-h-[calc(100dvh-14rem)] lg:overflow-auto lg:[&_thead_th]:sticky lg:[&_thead_th]:top-0 lg:[&_thead_th]:z-10 lg:[&_thead_th]:bg-cabecalho-tabela${fixaColuna} ${className}`}
    >
      {children}
    </div>
  );
}
