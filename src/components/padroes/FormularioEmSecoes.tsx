// Formulário longo em seções: uma coluna em tela pequena e média; seções lado a lado em tela larga. É só CSS, então girar o
// tablet ou redimensionar a janela não remonta o formulário nem apaga o que foi digitado.
import { BarraDeAcao } from "./BarraDeAcao";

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
      <legend className="mb-2 font-titulo text-lg font-extrabold text-tinta">{titulo}</legend>
      {children}
    </fieldset>
  );
}

/**
 * Os botões de enviar do formulário. No celular e no tablet ficam na barra fixa no pé da tela (o principal à direita, o
 * secundário à esquerda; a barra de navegação some enquanto ela existe). No computador viram a fileira de botões ao fim do
 * formulário, com largura de botão (não esticados). A ordem no HTML continua sendo "principal primeiro", para o teclado.
 */
export function AcoesDoFormulario({ children }: { children: React.ReactNode }) {
  return <BarraDeAcao>{children}</BarraDeAcao>;
}
