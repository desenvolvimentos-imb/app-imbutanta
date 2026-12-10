// O resumo do quiz para quem gerencia: quantas pessoas responderam e a média, só com 3 ou mais pessoas; antes disso, apenas
// "Poucas respostas ainda" (nenhum número que permita deduzir quem respondeu). Nunca mostra nomes, datas nem resultados individuais.
import { textoResumo, type ResumoQuiz as Resumo } from "@/lib/quiz/pontuacao";

export function ResumoQuiz({ resumo }: { resumo: Resumo }) {
  return (
    <p className="rounded-controle border border-borda bg-superficie p-3 text-base text-tinta" data-testid="resumo-quiz">
      <span className="font-bold">Resumo: </span>
      {textoResumo(resumo)}
    </p>
  );
}
