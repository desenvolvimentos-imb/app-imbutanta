// A marca "Concluído" (feature 017, RF-008, RF-029): símbolo + texto, nunca só cor. Fica junto ao título, então o leitor de tela
// lê "Título, Concluído" (o símbolo é decorativo; o texto é o que se anuncia). Etiqueta de sucesso com o "✓" desenhado (021).
import { Etiqueta } from "@/components/base/Etiqueta";

export function MarcaConcluido({ data }: { data?: string }) {
  return (
    <span data-testid="marca-concluido" className="inline-flex w-fit">
      <Etiqueta tom="sucesso" icone="confirmar">
        Concluído{data ? ` em ${data}` : ""}
      </Etiqueta>
    </span>
  );
}
