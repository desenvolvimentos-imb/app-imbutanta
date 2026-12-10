// Páginas sem a estrutura do app (feature 020): a versão para imprimir não tem menu, abas nem barra inferior. Quem precisa estar logado e ter permissão confere na própria página.
//
// Identidade visual (feature 021): a impressão NÃO herda o visual de tela. O corpo do app agora é creme e usa as fontes da identidade;
// aqui forçamos branco, preto e a fonte do sistema, para o papel e o PDF continuarem sóbrios e sem gastar tinta com fundo.
export default function LayoutImpressao({ children }: { children: React.ReactNode }) {
  return (
    <main id="conteudo" className="min-h-dvh flex-1 bg-white font-[system-ui,sans-serif] text-black">
      {children}
    </main>
  );
}
