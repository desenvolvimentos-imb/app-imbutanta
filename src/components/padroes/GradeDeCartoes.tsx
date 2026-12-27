// Lista de cartões: 1 coluna em tela pequena, 2 em média e 3 em larga. Os filhos devem ser <li>.
// `linhasNoCelular`: abaixo de 640 px os itens viram linhas de um cartão só, para mais deles caberem na tela (o filho cuida de não ter borda própria ali).
const GRADE = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";
const LINHAS_NO_CELULAR =
  "flex flex-col divide-y divide-linha-suave overflow-hidden rounded-cartao border border-borda bg-superficie sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent xl:grid-cols-3";

export function GradeDeCartoes({ children, rotulo, linhasNoCelular = false }: { children: React.ReactNode; rotulo?: string; linhasNoCelular?: boolean }) {
  return (
    <ul aria-label={rotulo} className={linhasNoCelular ? LINHAS_NO_CELULAR : GRADE}>
      {children}
    </ul>
  );
}
