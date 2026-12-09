// A marca "Concluído" (feature 017, RF-008, RF-029): símbolo + texto, nunca só cor. Fica junto ao título, então o leitor de tela
// lê "Título, Concluído" (o símbolo é decorativo; o texto é o que se anuncia).
export function MarcaConcluido({ data }: { data?: string }) {
  return (
    <span
      data-testid="marca-concluido"
      className="inline-flex w-fit items-center gap-1 rounded border border-green-800 bg-green-50 px-2 py-0.5 text-sm font-semibold text-green-950"
    >
      <span aria-hidden="true">✓</span>
      <span>Concluído{data ? ` em ${data}` : ""}</span>
    </span>
  );
}
