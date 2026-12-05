// Formulário longo em seções: uma coluna em tela pequena e média; seções lado a lado em tela larga. É só CSS, então girar o
// tablet ou redimensionar a janela não remonta o formulário nem apaga o que foi digitado.
export function FormularioEmSecoes({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
      {children}
    </div>
  );
}

/** Uma seção do formulário; `larga` ocupa as duas colunas em tela larga (ex.: o editor de blocos). */
export function SecaoDeFormulario({
  titulo,
  larga = false,
  children,
}: {
  titulo?: string;
  larga?: boolean;
  children: React.ReactNode;
}) {
  const classes = `flex min-w-0 flex-col gap-4 ${larga ? "lg:col-span-2" : ""}`;
  // Sem título é só um agrupamento visual (div); com título é um grupo nomeado para leitores de tela (fieldset + legend).
  if (!titulo) return <div className={classes}>{children}</div>;
  return (
    <fieldset className={classes}>
      <legend className="mb-2 text-lg font-semibold">{titulo}</legend>
      {children}
    </fieldset>
  );
}

/** Os botões de enviar do formulário: empilhados, com largura de botão (não esticados) em tela larga. */
export function AcoesDoFormulario({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-3 lg:max-w-sm">{children}</div>;
}
