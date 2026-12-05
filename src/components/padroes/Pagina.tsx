// Contêiner de conteúdo de uma tela. A casca (`CascoApp`) já dá o limite máximo de largura (90 rem) e as margens; a página
// só escolhe a variante. É AQUI (e no casco) que ficam as larguras de contêiner: telas não devem ter `max-w-*` próprio.
//  - "padrao":   usa a largura toda disponível (listas, tabelas, centrais).
//  - "estreita": poucos campos (ex.: um formulário curto), para não esticar sem necessidade.
//  - "leitura":  texto corrido, com largura de linha confortável (~70 caracteres).
const VARIANTES = {
  padrao: "",
  estreita: "max-w-2xl",
  leitura: "max-w-[44rem]",
} as const;

export function Pagina({ variante = "padrao", children }: { variante?: keyof typeof VARIANTES; children: React.ReactNode }) {
  return <div className={`flex w-full flex-col gap-4 ${VARIANTES[variante]}`}>{children}</div>;
}
