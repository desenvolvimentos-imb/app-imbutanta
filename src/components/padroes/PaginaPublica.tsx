// Padrão das páginas públicas com cabeçalho próprio (termos, privacidade, informativos públicos). `cabecalho` é o conteúdo da
// faixa do topo (cor da logo); `largura` escolhe a coluna: "leitura" (texto) ou "leitura-lateral" (texto com coluna ao lado em tela larga, ver `LeituraComLateral`) ou "lista" (cartões, com mais colunas em tela larga).
type Props = { cabecalho: React.ReactNode; largura: "leitura" | "leitura-lateral" | "lista"; children: React.ReactNode; rodape?: React.ReactNode };

const LARGURA = { leitura: "max-w-2xl", "leitura-lateral": "max-w-2xl lg:max-w-6xl", lista: "max-w-xl lg:max-w-5xl" } as const;

export function PaginaPublica({ cabecalho, largura, children, rodape }: Props) {
  return (
    <>
      <header className="bg-marca-logo px-4 py-3 text-texto-sobre-logo">
        <div className={`mx-auto flex items-center justify-between gap-3 ${LARGURA[largura]}`}>{cabecalho}</div>
      </header>
      <main className={`mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-6 ${LARGURA[largura]}`}>{children}</main>
      {rodape && <div className="px-4 pb-8">{rodape}</div>}
    </>
  );
}
