// Bolinha de quantidade (pendências, notificações novas). O número é só para quem enxerga; o texto equivalente (`sr-only`) é o que o
// leitor de tela lê. Some quando é zero: contador só existe para o que exige ação.
import { textoDoContador, textoParaLeitor } from "./contador-texto";

export function Contador({ quantidade, singular, plural, tom = "atencao", className = "" }: { quantidade: number; singular: string; plural: string; tom?: "atencao" | "erro"; className?: string }) {
  if (quantidade <= 0) return null;
  const cores = tom === "erro" ? "bg-erro text-na-marca" : "border border-atencao-texto/25 bg-atencao-fundo text-atencao-texto";
  return (
    <>
      <span aria-hidden="true" className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold leading-5 ${cores} ${className}`.trim()}>
        {textoDoContador(quantidade)}
      </span>
      <span className="sr-only">, {textoParaLeitor(quantidade, singular, plural)}</span>
    </>
  );
}
