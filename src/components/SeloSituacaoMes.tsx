// Situação do mês na conferência: ícone + texto + cor (nunca só a cor, WCAG). É um selo grande (destaque da tela), não a pílula pequena.
import { Icone, type NomeDoIcone } from "@/components/base/Icone";
import type { SituacaoDoMes } from "@/lib/louvor/tipos";

const ESTILO: Record<SituacaoDoMes, { texto: string; icone: NomeDoIcone; classes: string }> = {
  sem_pendencias: { texto: "Sem pendências", icone: "confirmar", classes: "border-sucesso-texto bg-sucesso-fundo text-sucesso-texto" },
  com_excecoes_do_lider: { texto: "Com exceções do líder", icone: "alerta", classes: "border-atencao-texto bg-atencao-fundo text-atencao-texto" },
  com_pendencias: { texto: "Com pendências", icone: "fechar", classes: "border-erro bg-erro-fundo text-erro-texto" },
};

export function SeloSituacaoMes({ situacao }: { situacao: SituacaoDoMes }) {
  const e = ESTILO[situacao];
  return (
    <span className={`inline-flex items-center gap-2 rounded-controle border-2 px-3 py-2 text-lg font-bold ${e.classes}`}>
      <Icone nome={e.icone} tamanho={22} />
      {e.texto}
    </span>
  );
}
