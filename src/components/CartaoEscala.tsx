// Item de lista de escalas do ministério: data em quadrado, evento, data e horário, situação e (para o gestor) o que precisa de
// atenção. O cartão inteiro é UM link para a escala (sem botão dentro).
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import { DataEmQuadrado } from "@/components/DataEmQuadrado";
import { DestaqueVaga } from "@/components/DestaqueVaga";
import type { EscalaResumo, SituacaoEscala } from "@/lib/escalas/consultas";
import { formatarDataHora } from "@/lib/escalas/datas";

const SELO: Record<SituacaoEscala, { texto: string; icone: NomeDoIcone; tom: TomEtiqueta }> = {
  rascunho: { texto: "Rascunho", icone: "relogio", tom: "atencao" },
  publicada: { texto: "Publicada", icone: "confirmar", tom: "sucesso" },
  cancelada: { texto: "Cancelada", icone: "fechar", tom: "erro" },
};

/** Situação da escala: ícone, texto e cor (nunca só a cor). */
export function SeloSituacao({ situacao }: { situacao: SituacaoEscala }) {
  const s = SELO[situacao];
  return (
    <Etiqueta tom={s.tom} icone={s.icone}>
      {s.texto}
    </Etiqueta>
  );
}

export function CartaoEscala({ ministerioId, escala, cultoCancelado = false }: { ministerioId: string; escala: EscalaResumo; cultoCancelado?: boolean }) {
  const ehGestor = escala.recusadas !== null;
  return (
    <li>
      <Link
        href={`/ministerios/${ministerioId}/escalas/${escala.id}`}
        className={`${classesCartao("padrao")} flex h-full gap-3.5 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}
      >
        <DataEmQuadrado data={escala.data} />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex items-start justify-between gap-2">
            <span className="break-words font-titulo text-[17px] font-extrabold leading-snug text-tinta">{escala.evento}</span>
            <SeloSituacao situacao={escala.situacao} />
          </span>
          <span className="text-[15px] text-tinta-suave">{formatarDataHora(escala.data, escala.horario)}</span>
          <span className="text-[15px] text-tinta-suave">
            {escala.total_vagas} {escala.total_vagas === 1 ? "vaga" : "vagas"}
          </span>
          <span className="flex flex-wrap gap-2">
            {cultoCancelado && <Etiqueta tom="erro" icone="fechar">Culto cancelado</Etiqueta>}
            {escala.vagas_abertas > 0 && <DestaqueVaga tipo="em_aberto" />}
            {ehGestor && (escala.recusadas ?? 0) > 0 && <DestaqueVaga tipo="recusada" />}
            {ehGestor && (escala.sem_resposta ?? 0) > 0 && <DestaqueVaga tipo="sem_resposta" />}
          </span>
        </span>
      </Link>
    </li>
  );
}
