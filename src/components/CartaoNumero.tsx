// Um número de relatório (feature 020): nome claro, o valor e COMO foi calculado (RF-023). Sem valor ("sem base") mostra "Nada neste período" em vez de
// um zero enganoso. Variação ou alerta levam símbolo e texto, nunca só cor (RF-030). Componente puro: vale na tela, na impressão e na tela do servidor.
// "Como foi calculado" (028): no computador fica recolhido num <details> (abre ao toque); no celular e na impressão a mesma frase aparece sempre, como antes.
// As duas versões ficam no HTML, mas só uma aparece por vez (a outra fica `display: none`, então o leitor de tela lê uma só).
import { Icone } from "@/components/base/Icone";
import { TEXTOS } from "@/lib/relatorios/texto";

export type TomDoCartao = "normal" | "atencao";

export function CartaoNumero({
  nome,
  valor,
  formula,
  tom = "normal",
  complemento,
}: {
  nome: string;
  /** `null` = sem base (percentual sem total, por exemplo). */
  valor: string | number | null;
  formula: string;
  tom?: TomDoCartao;
  complemento?: React.ReactNode;
}) {
  const semBase = valor === null;
  return (
    <div
      data-testid="cartao-numero"
      className={`flex h-full flex-col gap-1 rounded-cartao p-4 print:break-inside-avoid ${tom === "atencao" ? "border-2 border-atencao-texto bg-atencao-fundo" : "border border-borda bg-superficie"}`}
    >
      <p className="text-base font-bold text-tinta">{nome}</p>
      <p className={semBase ? "text-lg font-semibold text-tinta-suave" : "font-titulo text-3xl font-extrabold text-marca md:break-words"}>
        {tom === "atencao" && !semBase ? <Icone nome="alerta" tamanho={22} className="mr-1 inline" /> : null}
        {semBase ? TEXTOS.nadaNestePeriodo : valor}
        {tom === "atencao" && !semBase ? <span className="sr-only"> (precisa de atenção)</span> : null}
      </p>
      {complemento}
      <p className="text-sm text-tinta-suave md:hidden print:block">
        <span className="font-semibold">Como foi calculado:</span> {formula}.
      </p>
      <details data-testid="como-foi-calculado" className="mt-auto hidden md:block print:hidden">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-marca focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
          Como foi calculado
        </summary>
        <p className="pb-1 text-sm text-tinta-suave">{formula}.</p>
      </details>
    </div>
  );
}
