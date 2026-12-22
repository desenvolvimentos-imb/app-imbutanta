"use client";
// Um pedido de troca com as ações que a pessoa pode fazer agora (FR-030, FR-031, FR-034, FR-036):
// a indicada aceita ou recusa; o líder aprova (com avisos) ou recusa; quem pediu e o líder cancelam.
import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertasVaga } from "@/components/AlertasVaga";
import { BotaoEnviar } from "@/components/Botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { classesCartao } from "@/components/base/Cartao";
import { DataEmQuadrado } from "@/components/DataEmQuadrado";
import { SeloTroca } from "@/components/SeloTroca";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { PedidoTroca } from "@/lib/escalas/consultas";
import { formatarDataHora } from "@/lib/escalas/datas";
import type { EstadoVaga } from "@/lib/escalas/estado";
import { cancelarPedidoTroca, decidirTroca, responderPedidoTroca } from "@/app/(app)/pedidos-de-troca/acoes";

function Escondidos({ p, extra }: { p: PedidoTroca; extra: Record<string, string> }) {
  return (
    <>
      <input type="hidden" name="pedido" value={p.id} />
      <input type="hidden" name="ministerio" value={p.ministerio_id} />
      <input type="hidden" name="escala" value={p.escala_id} />
      {Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    </>
  );
}

function AcoesIndicada({ p }: { p: PedidoTroca }) {
  const [estado, aceitar] = useActionState<EstadoForm, FormData>(responderPedidoTroca, {});
  return (
    <div className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <div className="grid grid-cols-2 gap-3">
        <form action={aceitar}>
          <Escondidos p={p} extra={{ aceita: "1" }} />
          <BotaoEnviar aria-label={`Aceitar o pedido de ${p.solicitante}`}>Aceitar</BotaoEnviar>
        </form>
        <form action={aceitar}>
          <Escondidos p={p} extra={{ aceita: "0" }} />
          <BotaoEnviar variante="secundario" aria-label={`Recusar o pedido de ${p.solicitante}`}>Recusar</BotaoEnviar>
        </form>
      </div>
    </div>
  );
}

function AcoesLider({ p }: { p: PedidoTroca }) {
  const [estado, acao] = useActionState<EstadoVaga, FormData>(decidirTroca, {});
  const [dispensado, setDispensado] = useState<EstadoVaga | null>(null);
  const alertas = estado.alertas && dispensado !== estado ? estado.alertas : [];

  // "Continuar mesmo assim" reenvia a aprovação com a ciência do líder.
  const continuar = (formData: FormData) => {
    formData.set("ciente", "1");
    acao(formData);
  };

  // Sem aviso, "Aprovar" e "Recusar" ficam lado a lado; com aviso, o bloco do aviso ocupa a largura toda.
  return (
    <div className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <div className={alertas.length === 0 ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3"}>
        <form action={acao} className="flex flex-col gap-3">
          <Escondidos p={p} extra={{ aprova: "1" }} />
          <AlertasVaga alertas={alertas} aoDispensar={() => setDispensado(estado)} aoContinuar={continuar} />
          {alertas.length === 0 && <BotaoEnviar aria-label={`Aprovar a troca de ${p.solicitante} para ${p.indicada}`}>Aprovar</BotaoEnviar>}
        </form>
        <form action={acao}>
          <Escondidos p={p} extra={{ aprova: "0" }} />
          <BotaoEnviar variante="secundario" aria-label={`Recusar a troca de ${p.solicitante} para ${p.indicada}`}>Recusar</BotaoEnviar>
        </form>
      </div>
    </div>
  );
}

function BotaoCancelar({ p }: { p: PedidoTroca }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(cancelarPedidoTroca, {});
  return (
    <form action={acao} className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      <Escondidos p={p} extra={{}} />
      <BotaoEnviar variante="secundario" aria-label={`Cancelar pedido de troca: ${p.evento}`}>Cancelar pedido</BotaoEnviar>
    </form>
  );
}

export function CartaoPedidoTroca({ pedido: p }: { pedido: PedidoTroca }) {
  return (
    <li className={`${classesCartao("padrao")} flex flex-col gap-3`}>
      <Link href={`/ministerios/${p.ministerio_id}/escalas/${p.escala_id}`}
            className="flex gap-3.5 rounded-controle focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
        <DataEmQuadrado data={p.data} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[13px] font-bold text-tinta-suave">{p.ministerio}</span>
          <span className="break-words font-titulo text-[17px] font-extrabold leading-snug text-tinta">{p.evento}</span>
          <span className="text-[15px] text-tinta">{formatarDataHora(p.data, p.horario)}</span>
          <span className="text-[15px] text-tinta-suave">Vaga: {p.funcao}{p.rotulo ? ` · ${p.rotulo}` : ""}</span>
        </span>
      </Link>
      <p className="text-base">
        <span className="font-bold">{p.solicitante}</span> pede que <span className="font-bold">{p.indicada}</span> assuma a vaga.
      </p>
      <div><SeloTroca situacao={p.situacao} /></div>
      {p.pode_responder && <AcoesIndicada p={p} />}
      {p.pode_decidir && <AcoesLider p={p} />}
      {p.pode_cancelar && <BotaoCancelar p={p} />}
    </li>
  );
}
