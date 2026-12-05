// Padrão das páginas públicas com cabeçalho próprio (termos, privacidade, informativos públicos). `cabecalho` é o conteúdo do
// cabeçalho azul; `largura` escolhe a coluna: "leitura" (texto) ou "lista" (cartões, com mais colunas em tela larga).
type Props = { cabecalho: React.ReactNode; largura: "leitura" | "lista"; children: React.ReactNode; rodape?: React.ReactNode };

const LARGURA = { leitura: "max-w-2xl", lista: "max-w-xl lg:max-w-5xl" } as const;

export function PaginaPublica({ cabecalho, largura, children, rodape }: Props) {
  return (
    <>
      <header className="border-b border-slate-300 bg-blue-900 px-4 py-3 text-white">
        <div className={`mx-auto flex items-center justify-between gap-3 ${LARGURA[largura]}`}>{cabecalho}</div>
      </header>
      <main className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-6 ${LARGURA[largura]}`}>{children}</main>
      {rodape && <div className="px-4 pb-8">{rodape}</div>}
    </>
  );
}
