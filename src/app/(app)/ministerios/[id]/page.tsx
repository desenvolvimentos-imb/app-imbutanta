import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AbasDoMinisterio } from "@/components/AbasDoMinisterio";
import { BotaoPedirEntrada } from "@/components/AcoesPedido";
import { CartaoEscala } from "@/components/CartaoEscala";
import { classesBotao } from "@/components/estilos-botao";
import { FaixaDeAtencao } from "@/components/FaixaDeAtencao";
import { MensagemInfo } from "@/components/MensagemErro";
import { AbaCultos, FerramentasDoMinisterio, type Ferramenta } from "@/components/cultos/AbaCultos";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { MesDoLouvor } from "@/components/louvor/MesDoLouvor";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Segmentado } from "@/components/base/Segmentado";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { hoje } from "@/lib/disponibilidade/datas";
import { cultosDasEscalas, cultosDoMinisterio, organizoCultos } from "@/lib/cultos/consultas";
import { contarEscalasComVagasAbertas, listarEscalasMinisterio } from "@/lib/escalas/consultas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { lerDadosLouvor, lerEscalasDoMes, ministerioTemGeracao } from "@/lib/louvor/dados";
import { mesEmMontagem, primeiroDiaDoMes } from "@/lib/louvor/mes";
import { consultaDoMes } from "@/lib/louvor/mes-na-tela";
import { listarMeusPedidos, listarMinhasParticipacoes, listarPedidosPendentes, obterMinisterio } from "@/lib/ministerios/consultas";
import { consultaPreEscolhida, itensDeAtencao, temFuncaoNoCulto } from "@/lib/ministerios/organizacao";
import { comVolta } from "@/lib/navegacao/volta";

export const metadata: Metadata = { title: "Ministério" };

const maisTarde = (a: string, b?: string | null) => (b && b > a ? b : a);

// A raiz do ministério é a aba Escalas (027), ou a aba Cultos quando ele tem função no culto (035): o que acontece agora. A Equipe e os Ajustes têm as suas abas. Quem ainda não participa
// vê só o cabeçalho e "Participar". Em Next.js 16, `params` e `searchParams` são Promises e precisam de await.
export default async function PaginaMinisterio({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ passadas?: string; culto?: string; mes?: string }> }) {
  const { id } = await params;
  const { passadas, culto: cultoPedido, mes: mesPedido } = await searchParams;
  const verPassadas = passadas === "1";
  const perfil = await exigirAcesso(`/ministerios/${id}`);

  // A RLS só entrega ministério desativado ao administrador; para os demais, "não encontrado".
  const ministerio = await obterMinisterio(id);
  if (!ministerio) notFound();

  const [gere, minhasParticipacoes, meusPedidos] = await Promise.all([
    ehGestorDoMinisterio(perfil, ministerio.id),
    listarMinhasParticipacoes(),
    listarMeusPedidos(),
  ]);
  const participacao = minhasParticipacoes.find((p) => p.ministerio_id === ministerio.id);
  const participa = Boolean(participacao);
  const podeGerir = ministerio.ativo && gere;
  const podeVerEscalas = gere || participa;
  const meuPapel = participacao?.papel;
  const pedidoPendente = meusPedidos.find((p) => p.ministerio_id === ministerio.id && p.situacao === "pendente");
  const dataDesativacao = ministerio.desativado_em
    ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(ministerio.desativado_em))
    : null;

  const [escalas, vagasAbertas, consultas, pedidos, temGeracao] = await Promise.all([
    podeVerEscalas ? listarEscalasMinisterio(ministerio.id, verPassadas) : Promise.resolve([]),
    podeGerir ? contarEscalasComVagasAbertas(ministerio.id) : Promise.resolve(0),
    podeGerir ? listarConsultasMinisterio(ministerio.id) : Promise.resolve([]),
    podeGerir ? listarPedidosPendentes().then((l) => l.filter((p) => p.ministerio_id === ministerio.id)) : Promise.resolve([]),
    gere ? ministerioTemGeracao(ministerio.id) : Promise.resolve(false),
  ]);
  const temCultos = temFuncaoNoCulto(ministerio);
  const base = `/ministerios/${ministerio.id}`;
  const cultos = await cultosDasEscalas(escalas.map((e) => e.id));
  // Ministério que monta escalas por regras (037): o mês inteiro numa tela. O mês é o pedido, o do culto de onde se volta ou o que está em montagem.
  const hojeSp = hoje();
  const mesPadrao = escalas.length === 0 ? primeiroDiaDoMes(maisTarde(hojeSp, consultas.find((c) => c.id === consultaPreEscolhida(consultas))?.primeira_data)) : mesEmMontagem(hojeSp, escalas);
  const doCultoPedido = cultoPedido ? escalas.find((e) => cultos.get(e.id)?.ocorrencia_id === cultoPedido)?.data : undefined;
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mesPedido ?? "") ? `${mesPedido}-01` : doCultoPedido ? primeiroDiaDoMes(doCultoPedido) : mesPadrao;
  const doMes = podeVerEscalas && ministerio.ativo && !verPassadas ? await lerEscalasDoMes(ministerio.id, mes) : null;
  const porMes = doMes?.tem_geracao ? doMes : null;
  const retrato = porMes && podeGerir && temGeracao ? await lerDadosLouvor(ministerio.id, mes) : null;
  const [proximosCultos, organizo] = await Promise.all([
    !porMes && temCultos && podeVerEscalas && !verPassadas ? cultosDoMinisterio(ministerio.id) : Promise.resolve([]),
    ministerio.organiza_culto && podeVerEscalas ? organizoCultos() : Promise.resolve(false),
  ]);
  // Ferramentas (035): só o que este ministério usa e esta pessoa pode usar.
  const ferramentas: Ferramenta[] = [
    ...(podeGerir ? [
      { titulo: "Consultas de disponibilidade", apoio: "Perguntar quem pode servir", href: `${base}/disponibilidade` },
      { titulo: "Escala para outro evento", apoio: "Ensaio, reunião ou outro que não seja culto", href: `${base}/escalas/nova` },
    ] : []),
    ...(organizo ? [{ titulo: "Modelos de culto", apoio: "Ponto de partida para a ordem", href: comVolta("/cultos/modelos", ministerio.id) }] : []),
    ...(ministerio.cuida_das_musicas ? [{ titulo: "Biblioteca de músicas", href: comVolta("/musicas", ministerio.id) }] : []),
    // Na tela do mês, o passado são os meses anteriores.
    ...(porMes ? [] : [{ titulo: "Escalas passadas", href: `${base}?passadas=1` }]),
  ];
  const itens = itensDeAtencao({ vagasAbertas, pedidos: pedidos.length, consultasAbertas: consultas.filter((c) => c.aberta).length }, podeGerir)
    // Na tela do mês, vagas e disponibilidade já têm o seu lugar.
    .filter((i) => !porMes || i.id === "pedidos").map((i) => ({
    ...i,
    href: i.id === "vagas" ? `${base}#escalas` : i.id === "pedidos" ? `${base}/equipe` : `${base}/disponibilidade`,
  }));

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="break-words text-[28px] leading-tight">{ministerio.nome}</h1>
        {ministerio.descricao && <p className="text-base text-tinta-suave">{ministerio.descricao}</p>}
        {meuPapel && (
          <p>
            <Etiqueta tom={meuPapel === "lider" ? "neutra" : "discreta"}>{meuPapel === "lider" ? "Você lidera" : "Participante"}</Etiqueta>
          </p>
        )}
      </header>

      {!ministerio.ativo && (
        <MensagemInfo texto={`Ministério desativado${dataDesativacao ? ` em ${dataDesativacao}` : ""}. O histórico foi preservado.`} />
      )}

      <AbasDoMinisterio ministerio={ministerio} atual="escalas" gere={gere} participa={participa} />

      {ministerio.ativo && !participa && !gere && (
        <section aria-labelledby="titulo-entrar" className="flex flex-col gap-3">
          <h2 id="titulo-entrar" className="text-[19px] leading-snug">Participar deste ministério</h2>
          {pedidoPendente ? (
            <MensagemInfo texto="Você já pediu para entrar. Aguardando a decisão do líder." />
          ) : (
            <BotaoPedirEntrada ministerioId={ministerio.id} nome={ministerio.nome} />
          )}
        </section>
      )}

      {podeVerEscalas && (
        <>
          <FaixaDeAtencao itens={itens} />

          {porMes && (
            <MesDoLouvor ministerioId={ministerio.id} mes={mes} mesPadrao={mesPadrao} hoje={hojeSp} doMes={porMes}
                         dados={retrato?.dados ?? null} consulta={retrato ? consultaDoMes(retrato.dados) : null} cultoPedido={cultoPedido} pessoaId={perfil.id} />
          )}
          {!porMes && <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 id="escalas" className="text-[19px] leading-snug">{!temCultos ? "Escalas" : verPassadas ? "Escalas passadas" : "Próximos cultos"}</h2>
            {podeGerir && !temCultos && <Link href={`${base}/escalas/nova`} className={`${classesBotao("primario")} lg:w-auto lg:px-8`}>Nova escala</Link>}
          </div>}

          {/* Na aba Cultos (035) o passado fica nas ferramentas: um segundo controle embaixo das abas confundiria. */}
          {porMes ? null : !temCultos ? (
            <Segmentado
              rotuloDoGrupo="Período"
              opcoes={[
                { rotulo: "Próximas", href: base, atual: !verPassadas },
                { rotulo: "Passadas", href: `${base}?passadas=1`, atual: verPassadas },
              ]}
            />
          ) : verPassadas && (
            <Link href={base} className="inline-flex min-h-11 items-center self-start text-base font-bold text-marca underline underline-offset-4">Ver os próximos cultos</Link>
          )}

          {porMes ? null : temCultos && !verPassadas ? (
            <AbaCultos ministerio={ministerio} cultos={proximosCultos} escalas={escalas} gere={gere} cultoPedido={cultoPedido} />
          ) : escalas.length === 0 ? (
            <EstadoVazio
              icone="calendario"
              titulo={verPassadas ? "Nenhuma escala passada." : "Nenhuma escala próxima."}
              texto={podeGerir && !verPassadas ? "Crie a primeira escala: ela nasce como rascunho e só aparece para os participantes depois de publicada." : undefined}
            />
          ) : (
            <GradeDeCartoes>
              {escalas.map((e) => <CartaoEscala key={e.id} ministerioId={ministerio.id} escala={e} cultoCancelado={cultos.get(e.id)?.cancelado} />)}
            </GradeDeCartoes>
          )}

          {podeGerir && !porMes && !temCultos && (
            <Link href={`${base}/disponibilidade`} className="inline-flex min-h-11 items-center gap-2 self-start text-base font-bold text-marca underline underline-offset-4">
              Consultas de disponibilidade
            </Link>
          )}
          {(temCultos || porMes) && !verPassadas && ferramentas.length > 0 && <FerramentasDoMinisterio itens={ferramentas} />}
        </>
      )}
    </>
  );
}
