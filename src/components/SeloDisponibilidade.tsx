// Situação de uma pessoa numa data: ícone + texto + cor (nunca só a cor, WCAG).
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import type { SituacaoNaData } from "@/lib/disponibilidade/consultas";

const ESTILO: Record<SituacaoNaData, { texto: string; icone: NomeDoIcone; tom: TomEtiqueta }> = {
  disponivel: { texto: "Disponível", icone: "confirmar", tom: "sucesso" },
  indisponivel: { texto: "Indisponível", icone: "fechar", tom: "erro" },
  sem_resposta: { texto: "Sem resposta", icone: "ajuda", tom: "atencao" },
};

export function SeloDisponibilidade({ situacao, preenchidaPeloLider = false }: { situacao: SituacaoNaData; preenchidaPeloLider?: boolean }) {
  const e = ESTILO[situacao];
  return (
    <Etiqueta tom={e.tom} icone={e.icone}>
      {e.texto}
      {preenchidaPeloLider && <span className="font-normal"> (preenchido pelo líder)</span>}
    </Etiqueta>
  );
}

/** Selo da situação da consulta: aberta ou fechada, com o motivo. */
export function SeloConsulta({ aberta, motivo }: { aberta: boolean; motivo: "lider" | "prazo" | "ministerio_desativado" | null }) {
  if (aberta) return <Etiqueta tom="sucesso" icone="confirmar">Aberta</Etiqueta>;
  const texto = motivo === "prazo" ? "Prazo encerrado" : motivo === "ministerio_desativado" ? "Ministério desativado" : "Fechada";
  return <Etiqueta tom="neutra" icone="relogio">{texto}</Etiqueta>;
}
