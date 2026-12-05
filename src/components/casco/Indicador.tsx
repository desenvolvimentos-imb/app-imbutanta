// Bolinha com a quantidade de pendências. O número é só para quem enxerga; o texto equivalente (`sr-only`) é o que o leitor
// de tela lê, e sempre traz o número exato. Acima de 99 mostra "99+" para não estourar o espaço. Some quando é zero:
// indicador só existe para o que exige ação (RF-004).
export function Indicador({ quantidade }: { quantidade: number }) {
  if (quantidade <= 0) return null;
  const texto = quantidade === 1 ? "1 pendência" : `${quantidade} pendências`;
  return (
    <>
      <span
        aria-hidden="true"
        className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-red-700 px-1.5 text-[0.7rem] font-bold leading-5 text-white"
      >
        {quantidade > 99 ? "99+" : quantidade}
      </span>
      <span className="sr-only">
        , {texto}
      </span>
    </>
  );
}

/** Só a bolinha, sem número (usada sobre o botão do menu da pessoa, onde o espaço é pequeno). */
export function Ponto({ quantidade }: { quantidade: number }) {
  if (quantidade <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -right-1 -top-1 inline-flex size-4 items-center justify-center rounded-full border-2 border-blue-900 bg-red-600"
    />
  );
}
