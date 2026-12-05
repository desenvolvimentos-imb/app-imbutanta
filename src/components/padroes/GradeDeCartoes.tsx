// Lista de cartões: 1 coluna em tela pequena, 2 em média e 3 em larga. Os filhos devem ser <li>.
export function GradeDeCartoes({ children, rotulo }: { children: React.ReactNode; rotulo?: string }) {
  return (
    <ul aria-label={rotulo} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {children}
    </ul>
  );
}
