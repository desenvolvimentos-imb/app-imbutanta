// Quem tem aptidão vocal ou de ministro mas está sem sexo informado não entra na composição vocal (aviso do Louvor).
// Puro: a Equipe (027) e o Resultado do mês usam a mesma conta que o painel antigo fazia.
import { normalizarNome } from "@/lib/louvor/modelo-escala";

const EXIGEM_SEXO = new Set(["vocal", "ministro de louvor"]);

export function idsSemSexoNaComposicao(
  participantes: { id: string; sexo: "masculino" | "feminino" | null; aptidoes: { funcao: string }[] }[],
): string[] {
  return participantes.filter((p) => p.sexo === null && p.aptidoes.some((a) => EXIGEM_SEXO.has(normalizarNome(a.funcao)))).map((p) => p.id);
}

export function textoSemSexo(n: number): string | undefined {
  if (n === 0) return undefined;
  return n === 1
    ? "1 participante com aptidão vocal ou de ministro está sem sexo informado e não entrará nas vagas da composição vocal. Peça a ela que informe em Minha conta."
    : `${n} participantes com aptidão vocal ou de ministro estão sem sexo informado e não entrarão nas vagas da composição vocal. Peça a elas que informem em Minha conta.`;
}
