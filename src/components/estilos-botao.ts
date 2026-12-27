// Estilos dos botões (funcionalidade 021). Fica fora de Botao.tsx (que é um componente de cliente) para poder ser usado também em
// páginas de servidor, por exemplo em links com aparência de botão. Altura mínima 48 px (52 px em formulário e na barra de ação);
// o foco aparece como contorno de 3 px e só no teclado (`focus-visible`), para um toque não deixar o botão "marcado".

export type Variante = "primario" | "secundario" | "perigo" | "sobreMarca" | "contornoSobreMarca" | "link";

/** `formulario` é o botão de enviar de formulários e da barra de ação: um pouco mais alto, para o polegar. */
export type TamanhoBotao = "padrao" | "formulario";

const BASE = "inline-flex items-center justify-center text-base font-bold focus-visible:outline-3 focus-visible:outline-offset-2 disabled:opacity-60";
const CAIXA = "w-full rounded-controle px-5 py-2 text-center leading-snug";
const FOCO_MARCA = "focus-visible:outline-marca";
const FOCO_BRANCO = "focus-visible:outline-na-marca";

const ESTILOS: Record<Variante, string> = {
  primario: `${CAIXA} ${FOCO_MARCA} bg-marca text-na-marca hover:bg-marca/90`,
  secundario: `${CAIXA} ${FOCO_MARCA} border-2 border-borda-controle bg-superficie text-tinta hover:bg-fundo`,
  perigo: `${CAIXA} ${FOCO_MARCA} bg-erro text-na-marca hover:bg-erro/90`,
  // Sobre o cartão de destaque (fundo de marca): o primário vira branco com texto de marca e o secundário vira só contorno.
  sobreMarca: `${CAIXA} ${FOCO_BRANCO} bg-na-marca text-marca hover:bg-sobre-marca`,
  contornoSobreMarca: `${CAIXA} ${FOCO_BRANCO} border-2 border-contorno-sobre-marca text-na-marca hover:bg-na-marca/10`,
  // Link-ação: sem fundo, mantém alvo de toque de 44 px. Não ocupa a linha inteira.
  link: `${FOCO_MARCA} min-h-11 rounded-md px-1 text-marca underline underline-offset-4 hover:bg-marca-clara`,
};

export const classesBotao = (variante: Variante = "primario", tamanho: TamanhoBotao = "padrao") => {
  const altura = variante === "link" ? "" : tamanho === "formulario" ? "min-h-13" : "min-h-12";
  return `${BASE} ${altura} ${ESTILOS[variante]}`.replace(/\s+/g, " ");
};
