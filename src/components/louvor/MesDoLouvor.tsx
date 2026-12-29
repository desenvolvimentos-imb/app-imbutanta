// A aba Cultos de um ministério que monta escalas por regras (037): o mês inteiro, o que falta resolver e quantas vezes cada pessoa serve. Quem
// participa vê só as escalas publicadas, sem as pendências de quem monta.
import Link from "next/link";
import { CLASSES_LINHA, CLASSES_LINHAS, classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { NavegacaoDeMes } from "@/components/base/NavegacaoDeMes";
import { classesBotao } from "@/components/estilos-botao";
import { PublicarMes } from "@/components/louvor/PublicarMes";
import { TabelaDoMes } from "@/components/louvor/TabelaDoMes";
import { TrocaDePessoa } from "@/components/louvor/TrocaDePessoa";
import { mesAnterior, mesSeguinte } from "@/lib/agenda/grade";
import type { DadosLouvor } from "@/lib/louvor/tipos";
import { dataCurta, rotuloDoMes } from "@/lib/louvor/mes";
import { faltaAlguem, paraResolver, participacoesNoMes, type ItemAResolver, type MesDoMinisterio, type ParticipacaoNoMes } from "@/lib/louvor/mes-na-tela";

type Props = {
  ministerioId: string;
  /** Primeiro dia do mês mostrado (AAAA-MM-01). */
  mes: string;
  /** O mês que abre sem escolher nenhum: o atalho "Hoje" volta para ele. */
  mesPadrao: string;
  hoje: string;
  doMes: MesDoMinisterio;
  /** Só para quem gere: o retrato do mês, de onde saem as pendências. */
  dados: DadosLouvor | null;
  /** Consulta com datas deste mês, para dizer quem respondeu e montar a partir dela. */
  consulta: { id: string; responderam: number; total: number; datas: string[] } | null;
  /** Culto de onde se volta: já vem aberto no celular. */
  cultoPedido?: string;
  /** Quem está lendo: vê em quais cultos serve. */
  pessoaId: string;
};

const PARTICIPACOES_VISIVEIS = 6;

export function MesDoLouvor({ ministerioId, mes, mesPadrao, hoje, doMes, dados, consulta, cultoPedido, pessoaId }: Props) {
  const base = `/ministerios/${ministerioId}`;
  const gere = dados !== null;
  const aaaaMm = mes.slice(0, 7);
  const nomeDoMes = rotuloDoMes(mes).split(" ")[0];
  const cultos = doMes.escalas.filter((e) => e.de_culto);
  const avulsas = doMes.escalas.filter((e) => !e.de_culto);
  const rascunhos = cultos.filter((e) => e.situacao === "rascunho" && e.data >= hoje);
  const faltam = rascunhos.reduce((n, e) => n + e.vagas.filter(faltaAlguem).length, 0);
  // Com tudo publicado não há o que montar: dali em diante é trocar nome a nome.
  const temOQueMontar = rascunhos.length > 0 || (consulta?.datas ?? []).some((d) => d >= hoje && !doMes.escalas.some((e) => e.data === d && e.situacao === "publicada"));
  const mesPassado = aaaaMm < hoje.slice(0, 7);
  const montar = `${base}/louvor/gerar?mes=${aaaaMm}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <NavegacaoDeMes rotulo="Mês das escalas" nomeDoMes={rotuloDoMes(mes)}
          anteriorHref={`${base}?mes=${mesAnterior(aaaaMm)}`} proximoHref={`${base}?mes=${mesSeguinte(aaaaMm)}`}
          hojeHref={mes === mesPadrao ? undefined : base} />
        {gere && cultos.length > 0 && !mesPassado && temOQueMontar && (
          <div className="flex flex-col gap-2 lg:flex-row-reverse">
            {rascunhos.length > 0 && <PublicarMes ministerioId={ministerioId} mes={mes} rascunhos={rascunhos.length} faltam={faltam} />}
            <Link href={montar} className={`${classesBotao("secundario")} lg:w-auto`}>{rascunhos.length > 0 ? "Montar de novo" : `Montar ${nomeDoMes}`}</Link>
          </div>
        )}
      </div>

      {cultos.length === 0 ? (
        gere && !mesPassado ? (
          <EstadoVazio icone="calendario" titulo={`${nomeDoMes[0].toUpperCase()}${nomeDoMes.slice(1)} ainda não foi montado.`}
            texto={consulta
              ? `${consulta.responderam} de ${consulta.total} pessoas responderam à consulta de disponibilidade.`
              : "Pergunte primeiro quem pode servir em cada data. Depois o app monta a escala do mês."}
            acao={consulta
              ? <Link href={montar} className={classesBotao("primario")}>Montar {nomeDoMes}</Link>
              : <Link href={`${base}/disponibilidade/nova`} className={classesBotao("primario")}>Perguntar a disponibilidade</Link>} />
        ) : (
          <EstadoVazio icone="calendario" titulo={mesPassado ? "Nenhuma escala neste mês." : `A escala de ${nomeDoMes} ainda não foi publicada.`} />
        )
      ) : (
        <TrocaDePessoa ministerioId={ministerioId}>
          {gere && rascunhos.length > 0 && (
            <p className="flex items-center gap-2 text-base text-tinta-suave">
              <Etiqueta tom="atencao" icone="relogio">Rascunho</Etiqueta>
              {rascunhos.length === cultos.length ? "Só os líderes veem." : `${rascunhos.map((e) => dataCurta(e.data)).join(", ")}: só os líderes veem.`}
            </p>
          )}
          <TabelaDoMes ministerioId={ministerioId} escalas={cultos} gere={gere} hoje={hoje} cultoPedido={cultoPedido} pessoaId={pessoaId} />
        </TrocaDePessoa>
      )}

      {dados && cultos.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          {!mesPassado && <ParaResolver itens={paraResolver(dados, doMes)} />}
          <Participacoes pessoas={participacoesNoMes(dados)} todasHref={`${base}/resultado?mes=${aaaaMm}`} />
        </div>
      )}

      {avulsas.length > 0 && (
        <section aria-labelledby="titulo-avulsas" className="flex flex-col gap-3">
          <h2 id="titulo-avulsas" className="text-[19px] leading-snug">Outras escalas do mês</h2>
          <ul className={CLASSES_LINHAS}>
            {avulsas.map((e) => (
              <li key={e.id}>
                <Link href={`${base}/escalas/${e.id}`} className={CLASSES_LINHA}>
                  <span className="min-w-0 flex-1 break-words text-base font-bold">{e.evento}</span>
                  <span className="text-base text-tinta-suave">{dataCurta(e.data)}, {e.horario}</span>
                  <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ParaResolver({ itens }: { itens: ItemAResolver[] }) {
  return (
    <section aria-labelledby="titulo-resolver" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
      <h2 id="titulo-resolver" className="text-[19px] leading-snug">Para você resolver</h2>
      {itens.length === 0 ? (
        <p className="flex items-center gap-2 text-base"><Icone nome="confirmar" tamanho={20} className="text-sucesso-texto" />Nada. O mês está completo.</p>
      ) : (
        <ul className="flex flex-col gap-2.5 text-base">
          {itens.map((i) => (
            <li key={`${i.quando}${i.onde}${i.texto}`} className="break-words"><strong>{i.quando}{i.onde && `, ${i.onde}`}:</strong> {i.texto}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Participacoes({ pessoas, todasHref }: { pessoas: ParticipacaoNoMes[]; todasHref: string }) {
  const comExplicacao = pessoas.filter((p) => p.explicacao).length;
  return (
    <section aria-labelledby="titulo-participacoes" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
      <h2 id="titulo-participacoes" className="text-[19px] leading-snug">Participações no mês</h2>
      <ul className="flex flex-col divide-y divide-linha-suave">
        {pessoas.slice(0, Math.max(PARTICIPACOES_VISIVEIS, comExplicacao)).map((p) => (
          <li key={p.pessoaId} className="flex items-baseline gap-3 py-1.5 text-base">
            <span className="min-w-0 flex-1 break-words">
              {p.nome}
              {p.explicacao && <span className="block text-sm text-tinta-suave">{p.explicacao}</span>}
            </span>
            <strong>{p.vezes}<span className="sr-only"> {p.vezes === 1 ? "vez" : "vezes"}</span></strong>
          </li>
        ))}
      </ul>
      <Link href={todasHref} className={`${classesBotao("link")} self-start`}>Ver todas as pessoas</Link>
    </section>
  );
}
