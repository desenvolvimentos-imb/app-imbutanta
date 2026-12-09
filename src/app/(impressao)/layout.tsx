// Páginas sem a estrutura do app (feature 020): a versão para imprimir não tem menu, abas nem barra inferior. Quem precisa estar logado e ter permissão confere na própria página.
export default function LayoutImpressao({ children }: { children: React.ReactNode }) {
  return <main id="conteudo">{children}</main>;
}
