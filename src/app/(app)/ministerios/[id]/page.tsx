import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AbasDoMinisterio } from "@/components/AbasDoMinisterio";
import { BotaoPedirEntrada } from "@/components/AcoesPedido";
import { BotaoNovaEscala } from "@/components/BotaoNovaEscala";
import { CartaoEscala } from "@/components/CartaoEscala";
import { FaixaDeAtencao } from "@/components/FaixaDeAtencao";
import { MensagemInfo } from "@/components/MensagemErro";
import { SeloSituacaoMes } from "@/components/SeloSituacaoMes";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { Segmentado } from "@/components/base/Segmentado";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { cultosDasEscalas } from "@/lib/cultos/consultas";
import { contarEscalasComVagasAbertas, listarEscalasMinisterio } from "@/lib/escalas/consultas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { ministerioTemGeracao } from "@/lib/louvor/dados";
import { normalizarNome } from "@/lib/louvor/modelo-escala";
import { lerSituacaoDoMes } from "@/lib/louvor/situacao-mes";
import { listarMeusPedidos, listarMinhasParticipacoes, listarPedidosPendentes, obterMinisterio } from "@/lib/ministerios/consultas";
import { itensDeAtencao } from "@/lib/ministerios/organizacao";

export const metadata: Metadata = { title: "Ministério" };

// A raiz do ministério é a aba Escalas (027): o que acontece agora. A Equipe e os Ajustes têm as suas abas. Quem ainda não participa
// vê só o cabeçalho e "Participar". Em Next.js 16, `params` e `searchParams` são Promises e precisam de await.
export default async function PaginaMinisterio({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ passadas?: string }> }) {
  const { id } = await params;
  const { passadas } = await searchParams;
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
  const situacao = podeGerir && temGeracao ? await lerSituacaoDoMes(ministerio.id) : null;
  // A biblioteca de músicas (033) é do Louvor, reconhecido pelo nome como na geração de escalas (005).
  const ehLouvor = ministerio.ativo && normalizarNome(ministerio.nome) === "louvor";
  const base = `/ministerios/${ministerio.id}`;
  const cultos = await cultosDasEscalas(escalas.map((e) => e.id));
  const itens = itensDeAtencao({ vagasAbertas, pedidos: pedidos.length, consultasAbertas: consultas.filter((c) => c.aberta).length }, podeGerir).map((i) => ({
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

      <AbasDoMinisterio ministerioId={ministerio.id} atual="escalas" gere={gere} participa={participa} />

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

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 id="escalas" className="text-[19px] leading-snug">Escalas</h2>
            {podeGerir && <BotaoNovaEscala ministerioId={ministerio.id} temGeracao={temGeracao} />}
          </div>

          <Segmentado
            rotuloDoGrupo="Período"
            opcoes={[
              { rotulo: "Próximas", href: base, atual: !verPassadas },
              { rotulo: "Passadas", href: `${base}?passadas=1`, atual: verPassadas },
            ]}
          />

          {escalas.length === 0 ? (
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

          {ehLouvor && (
            <Link href="/musicas" className="inline-flex min-h-11 items-center gap-2 self-start text-base font-bold text-marca underline underline-offset-4">
              Biblioteca de músicas
            </Link>
          )}

          {podeGerir && (
            <div className="flex flex-col gap-3">
              {situacao && (
                <Link href={`${base}/resultado`} className={`${classesCartao("padrao")} flex items-center gap-3 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}>
                  <span className="flex min-w-0 flex-1 flex-col gap-2">
                    <span className="text-lg font-bold">Resultado do mês</span>
                    <span><SeloSituacaoMes situacao={situacao.situacao} /></span>
                    {situacao.vagasEmAberto > 0 && (
                      <span className="text-base font-bold text-atencao-texto">
                        {situacao.vagasEmAberto === 1 ? "1 vaga em aberto" : `${situacao.vagasEmAberto} vagas em aberto`} nas escalas do mês
                      </span>
                    )}
                  </span>
                  <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
                </Link>
              )}
              <Link href={`${base}/disponibilidade`} className="inline-flex min-h-11 items-center gap-2 self-start text-base font-bold text-marca underline underline-offset-4">
                Consultas de disponibilidade
              </Link>
            </div>
          )}
        </>
      )}
    </>
  );
}
