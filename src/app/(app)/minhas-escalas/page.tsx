import type { Metadata } from "next";
import Link from "next/link";
import { BotoesResposta } from "@/components/BotoesResposta";
import { Segmentado } from "@/components/base/Segmentado";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { DataEmQuadrado } from "@/components/DataEmQuadrado";
import { classesBotao } from "@/components/estilos-botao";
import { SeloResposta } from "@/components/SeloResposta";
import { exigirAcesso } from "@/lib/auth/sessao";
import { minhasEscalas, type MinhaEscala } from "@/lib/escalas/consultas";
import { formatarDataHora } from "@/lib/escalas/datas";
import { BotaoFolhaDoCulto } from "@/components/folha-culto/BotaoFolhaDoCulto";
import { AvisoDeDivergencia } from "@/components/folha-culto/AvisoDeDivergencia";
import { cultosDasMinhasEscalas } from "@/lib/folha-culto/consultas";
import type { CultoDaMinhaEscala } from "@/lib/folha-culto/tipos";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Minhas escalas" };

const ROTULO_SECAO = "text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave";

function CartaoMinhaEscala({ e, culto }: { e: MinhaEscala; culto?: CultoDaMinhaEscala }) {
  return (
    <li className={`${classesCartao("padrao")} flex flex-col gap-3`}>
      <Link href={`/ministerios/${e.ministerio_id}/escalas/${e.escala_id}`} className="flex gap-3.5 rounded-controle focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
        <DataEmQuadrado data={e.data} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[13px] font-bold text-tinta-suave">{e.ministerio}</span>
          <span className="break-words font-titulo text-[17px] font-extrabold leading-snug text-tinta">{e.evento}</span>
          <span className="text-[15px] text-tinta">{formatarDataHora(e.data, e.horario)}</span>
          <span className="text-[15px] text-tinta-suave">Função: {e.funcoes.join(", ")}</span>
        </span>
      </Link>
      {e.situacao === "cancelada" ? (
        <p role="status">
          <Etiqueta tom="erro" icone="fechar">
            Cancelada
          </Etiqueta>
        </p>
      ) : (
        <div className="flex flex-col items-start gap-1.5">
          <SeloResposta resposta={e.minha_resposta} />
          {e.minha_resposta === "recusado" && e.motivo && <p className="text-[15px] text-tinta-suave">Motivo: {e.motivo}</p>}
        </div>
      )}
      {culto && (
        <div className="flex flex-col items-start gap-2">
          <AvisoDeDivergencia cancelado={culto.culto_cancelado} divergente={culto.divergente} />
          <BotaoFolhaDoCulto ocorrenciaId={culto.ocorrencia_id} podeVer />
        </div>
      )}
      {e.pode_responder && <BotoesResposta escalaId={e.escala_id} ministerioId={e.ministerio_id} evento={e.evento} atual={e.minha_resposta} />}
    </li>
  );
}

function Secao({ id, titulo, escalas, cultos }: {
  id: string;
  titulo: string;
  escalas: MinhaEscala[];
  cultos: ReadonlyMap<string, CultoDaMinhaEscala>;
}) {
  if (escalas.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className={ROTULO_SECAO}>
        {titulo}
      </h2>
      <GradeDeCartoes>
        {escalas.map((e) => (
          <CartaoMinhaEscala key={e.escala_id} e={e} culto={cultos.get(e.escala_id)} />
        ))}
      </GradeDeCartoes>
    </section>
  );
}

// "Minhas escalas": a tela existe para todos, inclusive para quem não está escalado (FR-021).
// Nas próximas, o que espera resposta vem primeiro (guia, princípio 2): "Precisam da sua resposta", depois "Próximas confirmadas" e,
// por fim, o que já não pede ação (recusadas, canceladas e as que já começaram sem resposta).
// Em Next.js 16, `searchParams` é uma Promise e precisa de await.
export default async function PaginaMinhasEscalas({ searchParams }: { searchParams: Promise<{ passadas?: string }> }) {
  const { passadas } = await searchParams;
  const verPassadas = passadas === "1";
  await exigirAcesso("/minhas-escalas");
  const [escalas, vinculos] = await Promise.all([minhasEscalas(verPassadas), cultosDasMinhasEscalas()]);
  const cultos = new Map(vinculos.map((culto) => [culto.escala_id, culto]));

  const precisam = escalas.filter((e) => e.situacao !== "cancelada" && e.minha_resposta === "pendente" && e.pode_responder);
  const confirmadas = escalas.filter((e) => e.situacao !== "cancelada" && e.minha_resposta === "confirmado");
  const jaTratadas = new Set([...precisam, ...confirmadas].map((e) => e.escala_id));
  const outras = escalas.filter((e) => !jaTratadas.has(e.escala_id));

  return (
    <>
      <h1 className="text-[28px] leading-tight">Minhas escalas</h1>

      <Segmentado
        rotuloDoGrupo="Período"
        opcoes={[
          { rotulo: "Próximas", href: "/minhas-escalas", atual: !verPassadas },
          { rotulo: "Passadas", href: "/minhas-escalas?passadas=1", atual: verPassadas },
        ]}
      />

      {escalas.length === 0 ? (
        verPassadas ? (
          <EstadoVazio
            icone="calendario"
            titulo="Você não tem escalas passadas."
            texto="As escalas em que você serviu aparecem aqui depois que o dia passa."
            acao={
              <Link href="/minhas-escalas" className={classesBotao("primario")}>
                Ver próximas escalas
              </Link>
            }
          />
        ) : (
          <EstadoVazio
            icone="calendario"
            titulo="Você não está escalado em nenhuma escala próxima."
            texto="Quando um líder colocar você em uma escala, ela aparece aqui e você recebe uma notificação."
            acao={
              <Link href="/meus-ministerios" className={classesBotao("primario")}>
                Ver meus ministérios
              </Link>
            }
          />
        )
      ) : verPassadas ? (
        <GradeDeCartoes>
          {escalas.map((e) => (
            <CartaoMinhaEscala key={e.escala_id} e={e} culto={cultos.get(e.escala_id)} />
          ))}
        </GradeDeCartoes>
      ) : (
        <>
          <Secao id="titulo-precisam" titulo="Precisam da sua resposta" escalas={precisam} cultos={cultos} />
          <Secao id="titulo-confirmadas" titulo="Próximas confirmadas" escalas={confirmadas} cultos={cultos} />
          <Secao id="titulo-outras" titulo="Outras escalas" escalas={outras} cultos={cultos} />
        </>
      )}
    </>
  );
}
