import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cadastroAdiado, COOKIE_ADIAR_CADASTRO } from "@/lib/auth/adiar-cadastro";
import { COMPLETAR_CADASTRO } from "@/lib/auth/permissoes";
import { LIMITE_AVISOS_INICIO, SecaoAvisosInicio } from "@/components/SecaoAvisosInicio";
import { CartaoProximosEventos } from "@/components/CartaoProximosEventos";
import { proximosEventos } from "@/lib/agenda/consultas";
import { hojeEmBrasilia } from "@/lib/agenda/formatar";
import { ConviteNotificacoes } from "@/components/ConviteNotificacoes";
import { ConviteInstalacao } from "@/components/ConviteInstalacao";
import { PainelDeAtencao } from "@/components/PainelDeAtencao";
import { ResumoProgresso } from "@/components/ResumoProgresso";
import { exigirAcesso } from "@/lib/auth/sessao";
import { devoMostrarConvite } from "@/lib/notificacoes/convite";
import { lerPreferencias } from "@/lib/notificacoes/consultas";
import { minhasEscalas } from "@/lib/escalas/consultas";
import { formatarHojePorExtenso } from "@/lib/escalas/datas";
import { listarAvisos } from "@/lib/avisos/consultas";
import { listarMinhasParticipacoes } from "@/lib/ministerios/consultas";
import { obterPendencias } from "@/lib/navegacao/pendencias";
import { lerContinuar, lerResumoProgresso } from "@/lib/progresso/consultas";
import { lerComecePorAqui } from "@/lib/trilhas/consultas";
import { CartaoComecePorAqui } from "@/components/CartaoComecePorAqui";
import { CartaoProximoCulto } from "@/components/CartaoProximoCulto";
import { cultosDasEscalas, lembretesDosCultos, meuProximoCulto } from "@/lib/cultos/consultas";
import { CartaoProximaEscala } from "./CartaoProximaEscala";

export const metadata: Metadata = { title: "Início" };

// Tela inicial (funcionalidade 012, refeita na 021): saudação, cartão de destaque da próxima escala, "Precisa de você" (o painel de
// atenção), o estudo em andamento e os avisos recentes. Os acessos que eram botões aqui estão na navegação principal, nas abas
// e no menu da pessoa (contracts/navegacao.md §5). As contagens do painel são as MESMAS que o casco pede (`obterPendencias` usa
// `cache`: uma só ida ao banco por requisição) e partem junto com a lista. A próxima escala vem de `minhasEscalas()` (a mesma consulta
// de "Minhas escalas") e saber se a pessoa tem ministério vem da consulta de "Meus ministérios": nenhuma consulta nova.
// No computador (lg) são duas colunas fixas; no celular, uma só. Um cartão de estudo apenas: a trilha "Comece por aqui" ou o resumo.
export default async function PaginaInicio() {
  const perfil = await exigirAcesso("/inicio");
  // Conta aprovada sem sexo ou telefone: a tela "Complete seu cadastro" aparece aqui, a menos que a pessoa tenha tocado "Agora não" nesta
  // sessão. Nenhuma outra tela exige isso (RF-020): ler escalas, avisos e estudos nunca é bloqueado.
  if (!perfil.cadastro_completo && !cadastroAdiado((await cookies()).get(COOKIE_ADIAR_CADASTRO)?.value)) redirect(COMPLETAR_CADASTRO);
  const [pendencias, avisos, notificacoes, progresso, continuar, comecePorAqui, escalas, participacoes, eventos, culto, lembretes] = await Promise.all([
    obterPendencias(perfil.papel, perfil.lidera),
    listarAvisos({ limite: LIMITE_AVISOS_INICIO }),
    // Falha ao ler as preferências nunca derruba a tela inicial: o convite só não aparece.
    lerPreferencias().catch(() => null),
    // Idem para o progresso dos estudos (feature 017): sem o resumo, o cartão simplesmente não aparece.
    lerResumoProgresso().catch(() => null),
    lerContinuar().catch(() => null),
    // Trilhas (019): o cartão "Comece por aqui" (só para quem ainda não concluiu a trilha marcada). Falha vira "sem cartão".
    lerComecePorAqui(),
    // Falha ao ler as escalas ou os ministérios também não derruba o Início: o cartão cai para "sem escala próxima".
    minhasEscalas().catch(() => []),
    listarMinhasParticipacoes().catch(() => null),
    // Agenda (024): falha vira "sem eventos", nunca derruba o Início.
    proximosEventos(hojeEmBrasilia()).catch(() => []),
    // Cultos (031): o cartão só aparece para quem está escalado; falha vira "sem cartão".
    meuProximoCulto().catch(() => null),
    // O que falta nos cultos da semana (035): falha vira "sem lembrete".
    lembretesDosCultos().catch(() => []),
  ]);
  // A próxima escala é a primeira que NÃO foi cancelada, por data e depois por horário (a tela de escalas já vem ordenada, mas não confiamos nisso).
  const proxima =
    [...escalas]
      .filter((e) => e.situacao !== "cancelada")
      .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))[0] ?? null;
  const cultoCancelado = proxima ? (await cultosDasEscalas([proxima.escala_id]).catch(() => null))?.get(proxima.escala_id)?.cancelado : false;
  // Sem conseguir ler os ministérios, não afirmamos que a pessoa não tem nenhum: o cartão só diz que não há escala próxima.
  const temMinisterio = participacoes === null || participacoes.length > 0;
  const convidar = notificacoes !== null && devoMostrarConvite({ temAparelho: notificacoes.tem_aparelho, recusado: notificacoes.convite.recusado, dispensadoEm: notificacoes.convite.dispensado_em }, new Date());

  const meusEstudos = progresso && <ResumoProgresso total={progresso.total} concluidos={progresso.concluidos} continuar={continuar} linkMeuProgresso titulo="Seus estudos" comNota={false} discreto />;

  return (
    <>
      <div className="flex flex-col gap-0.5">
        <p className="text-[15px] text-tinta-suave">{formatarHojePorExtenso()}</p>
        <h1 className="text-[25px] leading-8 lg:text-[30px] lg:leading-[38px]">Olá, {perfil.nome}!</h1>
      </div>
      {/* Uma coluna no celular, na ordem do texto. No computador, duas colunas fixas: à esquerda o que se consulta (escala, culto,
          eventos, avisos) e à direita o que espera a pessoa (pendências, convites e o único cartão de estudo). */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_auto_1fr] lg:items-start lg:gap-x-6">
        <div className="min-w-0 lg:col-start-1">
          <CartaoProximaEscala cultoCancelado={cultoCancelado} escala={proxima} temMinisterio={temMinisterio} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:row-span-5">
          <PainelDeAtencao pendencias={pendencias} contexto={{ papel: perfil.papel, lidera: perfil.lidera }} cultos={lembretes} />
          {/* Guia de instalação (025): só celular e tablet, no navegador; decide no aparelho, sem consulta. */}
          <ConviteInstalacao />
          {convidar && <ConviteNotificacoes />}
          {comecePorAqui ? (
            <CartaoComecePorAqui
              id={comecePorAqui.id}
              versao={comecePorAqui.versao}
              nome={comecePorAqui.nome}
              descricao={comecePorAqui.descricao}
              disponiveis={comecePorAqui.disponiveis}
              concluidos={comecePorAqui.concluidos}
              senao={meusEstudos}
            />
          ) : (
            meusEstudos
          )}
        </div>
        {culto && (
          <div className="min-w-0 lg:col-start-1">
            <CartaoProximoCulto culto={culto} />
          </div>
        )}
        <div className="min-w-0 lg:col-start-1">
          <CartaoProximosEventos itens={eventos} hoje={hojeEmBrasilia()} />
        </div>
        <div className="min-w-0 lg:col-start-1">
          <SecaoAvisosInicio itens={avisos.itens} />
        </div>
      </div>
    </>
  );
}
