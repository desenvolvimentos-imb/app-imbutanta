import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotaoPedirEntrada } from "@/components/AcoesPedido";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarContatosMinisterio } from "@/lib/perfil/consultas";
import { listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { ministerioTemGeracao } from "@/lib/louvor/dados";
import { contarEscalasComVagasAbertas, contarEscalasFuturas } from "@/lib/escalas/consultas";
import { CentralDeArea } from "@/components/padroes/CentralDeArea";
import { BuscaPessoa } from "@/components/BuscaPessoa";
import { ListaParticipantes } from "@/components/ListaParticipantes";
import { PedidosDeEntrada } from "@/app/(app)/aprovacoes/pedidos";
import {
  buscarPessoas,
  idsDosMinisteriosQueLidero,
  listarMeusPedidos,
  listarMinhasParticipacoes,
  listarParticipantes,
  listarPedidosPendentes,
  listarPessoasAprovadas,
  obterMinisterio,
} from "@/lib/ministerios/consultas";
import { FormularioEditarMinisterio, FormularioReativarMinisterio } from "./formularios";
import { desativarMinisterio } from "./actions";

export const metadata: Metadata = { title: "Ministério" };

// Em Next.js 16, `params` é uma Promise e precisa de await.
export default async function PaginaMinisterio({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ busca?: string }>;
}) {
  const { id } = await params;
  const { busca = "" } = await searchParams;
  const perfil = await exigirAcesso(`/ministerios/${id}`);

  // A RLS só entrega ministério desativado ao administrador; para os demais, "não encontrado".
  const ministerio = await obterMinisterio(id);
  if (!ministerio) notFound();

  const ehAdmin = perfil.papel === "administrador";
  const pessoas = ehAdmin && !ministerio.ativo ? await listarPessoasAprovadas() : [];

  // Gere quem é administrador ou líder DESTE ministério ativo (o banco confere de novo em cada ação).
  const lidero = perfil.lidera ? (await idsDosMinisteriosQueLidero()).includes(ministerio.id) : false;
  const podeGerir = ministerio.ativo && (ehAdmin || lidero);

  // O banco só devolve a lista a administrador, líder e participantes deste ministério.
  // Quem decide recebe também o telefone (o banco só devolve a quem gere o ministério); as duas consultas andam juntas.
  // Falha nos contatos não derruba a página: a lista aparece sem telefone.
  const [participantes, contatos] = await Promise.all([
    listarParticipantes(ministerio.id),
    podeGerir ? listarContatosMinisterio(ministerio.id).catch(() => new Map()) : Promise.resolve(new Map()),
  ]);
  const resultados = podeGerir ? await buscarPessoas(ministerio.id, busca) : [];
  // Pedidos de entrada pendentes DESTE ministério, para quem gere (o banco só entrega a quem pode).
  const pedidosDoMinisterio = podeGerir
    ? (await listarPedidosPendentes()).filter((p) => p.ministerio_id === ministerio.id)
    : [];

  // Situação da própria pessoa neste ministério: participa, já pediu ou pode pedir.
  const [minhasParticipacoes, meusPedidos] = await Promise.all([listarMinhasParticipacoes(), listarMeusPedidos()]);
  const participa = minhasParticipacoes.some((p) => p.ministerio_id === ministerio.id);
  const vagasAbertas = podeGerir ? await contarEscalasComVagasAbertas(ministerio.id) : 0;
  const temGeracao = podeGerir ? await ministerioTemGeracao(ministerio.id) : false;
  const consultasAbertas = podeGerir ? (await listarConsultasMinisterio(ministerio.id)).filter((c) => c.aberta).length : 0;
  // Antes de o administrador confirmar a desativação, o app diz quantas escalas futuras serão canceladas.
  const escalasFuturas = ehAdmin && ministerio.ativo ? await contarEscalasFuturas(ministerio.id) : 0;
  const avisoEscalas =
    escalasFuturas === 0
      ? ""
      : escalasFuturas === 1
        ? " Isto cancelará 1 escala futura (ela continua visível, marcada como cancelada)."
        : ` Isto cancelará ${escalasFuturas} escalas futuras (elas continuam visíveis, marcadas como canceladas).`;
  const pedidoPendente = meusPedidos.find((p) => p.ministerio_id === ministerio.id && p.situacao === "pendente");

  return (
    <>
      <h1 className="text-2xl font-bold">{ministerio.nome}</h1>
      {ministerio.descricao && <p className="text-lg text-slate-800">{ministerio.descricao}</p>}

      {!ministerio.ativo && (
        <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
          Ministério desativado
          {ministerio.desativado_em && (
            <>
              {" "}
              em{" "}
              {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" }).format(
                new Date(ministerio.desativado_em),
              )}
            </>
          )}
          . O histórico foi preservado.
        </p>
      )}

      {/* Central do ministério: poucas opções, agrupadas por finalidade, só as que a pessoa pode usar (as MESMAS condições de
          antes: gestão = administrador ou líder deste ministério ativo; ver escalas = participante ativo). */}
      {podeGerir && vagasAbertas > 0 && (
        <p role="status" className="rounded-lg border border-orange-800 bg-orange-50 p-3 text-base text-orange-950">
          {vagasAbertas === 1 ? "1 escala tem vagas em aberto." : `${vagasAbertas} escalas têm vagas em aberto.`}
        </p>
      )}
      {podeGerir && consultasAbertas > 0 && (
        <p role="status" className="rounded-lg border border-blue-900 bg-blue-50 p-3 text-base text-blue-950">
          {consultasAbertas === 1 ? "1 consulta de disponibilidade aberta." : `${consultasAbertas} consultas de disponibilidade abertas.`}
        </p>
      )}
      <CentralDeArea
        grupos={[
          {
            id: "escalas",
            titulo: "Escalas",
            opcoes: podeGerir
              ? [
                  { rotulo: "Escalas", href: `/ministerios/${ministerio.id}/escalas`, destaque: true },
                  { rotulo: "Nova escala", href: `/ministerios/${ministerio.id}/escalas/nova` },
                  { rotulo: "Funções e aptidões", href: `/ministerios/${ministerio.id}/funcoes` },
                  { rotulo: "Disponibilidade", href: `/ministerios/${ministerio.id}/disponibilidade` },
                ]
              : ministerio.ativo && participa
                ? [{ rotulo: "Ver escalas do ministério", href: `/ministerios/${ministerio.id}/escalas` }]
                : [],
          },
          {
            id: "escalas-automaticas",
            titulo: "Escalas automáticas",
            opcoes:
              podeGerir && temGeracao
                ? [
                    { rotulo: "Gerar escalas", href: `/ministerios/${ministerio.id}/louvor/gerar` },
                    { rotulo: "Louvor: escalas automáticas", href: `/ministerios/${ministerio.id}/louvor` },
                  ]
                : [],
          },
        ]}
      />

      {ministerio.ativo && !participa && (
        <section aria-labelledby="titulo-entrar" className="flex flex-col gap-3">
          <h2 id="titulo-entrar" className="text-lg font-semibold">
            Participar deste ministério
          </h2>
          {pedidoPendente ? (
            <p role="status" className="rounded-lg bg-slate-100 p-3 text-base">
              Você já pediu para entrar. Aguardando a decisão do líder.
            </p>
          ) : (
            <BotaoPedirEntrada ministerioId={ministerio.id} nome={ministerio.nome} />
          )}
        </section>
      )}

      {podeGerir && (
        <section aria-labelledby="titulo-pedidos-ministerio" className="flex flex-col gap-3">
          <h2 id="titulo-pedidos-ministerio" className="text-lg font-semibold">
            Pedidos de entrada ({pedidosDoMinisterio.length})
          </h2>
          <PedidosDeEntrada pedidos={pedidosDoMinisterio} />
        </section>
      )}

      {participantes.length > 0 || podeGerir ? (
        <section aria-labelledby="titulo-participantes" className="flex flex-col gap-4">
          <h2 id="titulo-participantes" className="text-lg font-semibold">
            Participantes ({participantes.length})
          </h2>
          <ListaParticipantes ministerioId={ministerio.id} participantes={participantes} podeGerir={podeGerir} contatos={Object.fromEntries(contatos)} />
          {podeGerir && <BuscaPessoa ministerioId={ministerio.id} termo={busca} resultados={resultados} />}
        </section>
      ) : null}

      {ehAdmin && (
        <section aria-labelledby="titulo-administrar" className="flex flex-col gap-4">
          <h2 id="titulo-administrar" className="text-lg font-semibold">
            Administrar ministério
          </h2>
          <FormularioEditarMinisterio ministerio={ministerio} />
          {ministerio.ativo ? (
            <AcaoComConfirmacao
              rotulo="Desativar ministério"
              rotuloConfirmar="Confirmar desativação"
              aviso={`O ministério sai da lista de ativos e deixa de receber pedidos. Participantes e histórico continuam registrados.${avisoEscalas}`}
              acao={desativarMinisterio}
              campos={{ id: ministerio.id }}
            />
          ) : (
            <FormularioReativarMinisterio id={ministerio.id} pessoas={pessoas} />
          )}
        </section>
      )}
    </>
  );
}
