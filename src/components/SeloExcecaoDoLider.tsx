// Marca ao lado da pessoa escalada: o líder foi avisado de que a vaga ultrapassa um limite obrigatório
// e continuou (005, RF-041). Só o gestor vê. Distinto da "exceção de acúmulo" (cadastro).
export function SeloExcecaoDoLider() {
  return (
    <span className="ml-2 inline-flex items-center gap-1 rounded border border-amber-800 bg-amber-50 px-2 py-0.5 text-sm font-semibold text-amber-950">
      <span aria-hidden="true">!</span> Exceção do líder
    </span>
  );
}
