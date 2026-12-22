// O cartão de destaque do Início (021, RF-014, RF-015, RF-017; decisão D10). Um só cartão com a coisa mais importante agora:
//  - tem escala próxima: data, ministério, função(ões), evento e horário, e a resposta em um toque ("Confirmar presença" / "Não posso",
//    as MESMAS ações de Minhas escalas) mais o link "Pedir troca", que leva à tela da escala (onde cada vaga tem o pedido de troca);
//  - não participa de nenhum ministério: boas-vindas, com o caminho para pedir entrada;
//  - participa de ministério, mas não tem escala próxima: avisa e leva a Escalas.
// Nenhuma regra nova: a escala vem de `minhasEscalas()` e as ações são as de `BotoesResposta`.
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { classesCartao } from "@/components/base/Cartao";
import { BotoesResposta } from "@/components/BotoesResposta";
import { classesBotao } from "@/components/estilos-botao";
import type { MinhaEscala } from "@/lib/escalas/consultas";
import { formatarDataPorExtenso, formatarHorario } from "@/lib/escalas/datas";

const ROTULO = "text-xs font-bold uppercase tracking-[0.08em] text-sobre-marca-rotulo";
const TITULO = "mt-1 font-titulo text-[26px] font-extrabold leading-8 text-na-marca";

export function CartaoProximaEscala({ escala, temMinisterio, cultoCancelado = false }: { escala: MinhaEscala | null; temMinisterio: boolean; cultoCancelado?: boolean }) {
  if (escala) return <ComEscala escala={escala} cultoCancelado={cultoCancelado} />;
  return temMinisterio ? <SemEscala /> : <BoasVindas />;
}

function ComEscala({ escala: e, cultoCancelado }: { escala: MinhaEscala; cultoCancelado: boolean }) {
  const linkTroca = (
    <Link
      href={`/ministerios/${e.ministerio_id}/escalas/${e.escala_id}`}
      aria-label={`Pedir troca: ${e.evento}`}
      className={`${classesBotao("contornoSobreMarca")} px-3!`}
    >
      Pedir troca
    </Link>
  );
  return (
    <section aria-labelledby="titulo-proxima-escala" className={`${classesCartao("destaque")} flex flex-col gap-4`}>
      <div>
        <p className={ROTULO}>Sua próxima escala</p>
        <h2 id="titulo-proxima-escala" className={TITULO}>
          {formatarDataPorExtenso(e.data)}
        </h2>
        <p className="mt-1.5 text-base text-sobre-marca">
          {e.ministerio} · {e.funcoes.join(", ")}
        </p>
        <p className="text-base text-sobre-marca">
          {e.evento} · {formatarHorario(e.horario)}
        </p>
        {cultoCancelado && (
          <p className="mt-2">
            <Etiqueta tom="erro" icone="fechar">Culto cancelado</Etiqueta>
          </p>
        )}
      </div>
      {!e.pode_responder ? (
        // O horário de início já passou: a resposta não pode mais ser mudada. Mostra só a situação, sem botões que não funcionariam.
        <p>
          <Situacao resposta={e.minha_resposta} />
        </p>
      ) : e.minha_resposta === "confirmado" ? (
        <div className="grid grid-cols-2 gap-3">
          <p className="flex items-center">
            <Etiqueta tom="sucesso" icone="confirmar">
              Confirmada
            </Etiqueta>
          </p>
          {linkTroca}
        </div>
      ) : (
        <BotoesResposta escalaId={e.escala_id} ministerioId={e.ministerio_id} evento={e.evento} atual={e.minha_resposta} variante="sobreMarca" acaoExtra={linkTroca} />
      )}
    </section>
  );
}

function Situacao({ resposta }: { resposta: MinhaEscala["minha_resposta"] }) {
  if (resposta === "confirmado") return <Etiqueta tom="sucesso" icone="confirmar">Confirmada</Etiqueta>;
  if (resposta === "recusado") return <Etiqueta tom="erro" icone="fechar">Recusada</Etiqueta>;
  return <Etiqueta tom="atencao" icone="ajuda">Sem resposta</Etiqueta>;
}

function SemEscala() {
  return (
    <section aria-labelledby="titulo-proxima-escala" className={`${classesCartao("destaque")} flex flex-col gap-4`}>
      <div>
        <p className={ROTULO}>Sua próxima escala</p>
        <h2 id="titulo-proxima-escala" className={TITULO}>
          Você não tem escala próxima
        </h2>
        <p className="mt-1.5 text-base text-sobre-marca">Quando um líder colocar você em uma escala, ela aparece aqui e você recebe uma notificação.</p>
      </div>
      <Link href="/minhas-escalas" className={classesBotao("sobreMarca")}>
        Ver escalas
      </Link>
    </section>
  );
}

function BoasVindas() {
  return (
    <section aria-labelledby="titulo-boas-vindas" className={`${classesCartao("destaque")} flex flex-col gap-4`}>
      <div>
        <p className={ROTULO}>Bem-vindo(a)</p>
        <h2 id="titulo-boas-vindas" className={TITULO}>
          Você ainda não está em nenhum ministério
        </h2>
        <p className="mt-1.5 text-base text-sobre-marca">Escolha onde quer servir. O líder do ministério avisa quando aceitar o seu pedido.</p>
      </div>
      <Link href="/meus-ministerios" className={`${classesBotao("sobreMarca")} gap-2`}>
        Ver ministérios
        <Icone nome="seta" tamanho={20} />
      </Link>
    </section>
  );
}
