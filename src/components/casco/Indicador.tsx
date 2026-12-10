// Bolinha com a quantidade de pendências. O número é só para quem enxerga; o texto equivalente (`sr-only`) é o que o leitor
// de tela lê, e sempre traz o número exato. Acima de 99 mostra "99+" para não estourar o espaço. Some quando é zero:
// indicador só existe para o que exige ação (RF-004). Usa o `Contador` da identidade visual (funcionalidade 021).
import { Contador } from "@/components/base/Contador";

export function Indicador({ quantidade, className = "ml-1" }: { quantidade: number; className?: string }) {
  return <Contador quantidade={quantidade} singular="pendência" plural="pendências" className={className} />;
}

/** Só a bolinha, sem número (usada sobre o botão do menu da pessoa, onde o espaço é pequeno). */
export function Ponto({ quantidade }: { quantidade: number }) {
  if (quantidade <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -right-0.5 -top-0.5 inline-flex size-4 items-center justify-center rounded-full border-2 border-fundo bg-erro"
    />
  );
}
