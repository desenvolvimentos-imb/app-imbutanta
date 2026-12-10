// Telas de leitura: o texto mantém largura de linha confortável (até 44 rem) e a lateral (informações e ações) ocupa a coluna
// ao lado em tela larga, sem faixas vazias sem função. Em tela pequena e média: texto, mídia e depois a lateral, em coluna.
// A mídia (vídeo, fotos de estudo) pode passar da largura do texto: ocupa as duas colunas.
// O corpo do texto é maior (17 px com entrelinha de 27 px): quem lê um estudo no celular, muitas vezes mais velho, não força a vista.
type Props = { children: React.ReactNode; lateral?: React.ReactNode; midia?: React.ReactNode };

export function LeituraComLateral({ children, lateral, midia }: Props) {
  return (
    <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,44rem)_minmax(16rem,1fr)] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-4 text-[17px] leading-[27px]">{children}</div>
      {lateral && <aside className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:self-start">{lateral}</aside>}
      {midia && <div className="min-w-0 lg:col-span-2">{midia}</div>}
    </div>
  );
}
