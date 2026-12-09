import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cadastroAdiado, COOKIE_ADIAR_CADASTRO } from "@/lib/auth/adiar-cadastro";
import { COMPLETAR_CADASTRO } from "@/lib/auth/permissoes";
import { LIMITE_INFORMATIVOS_INICIO, SecaoInformativosInicio } from "@/components/SecaoInformativosInicio";
import { ConviteAvisos } from "@/components/ConviteAvisos";
import { PainelDeAtencao } from "@/components/PainelDeAtencao";
import { ResumoProgresso } from "@/components/ResumoProgresso";
import { exigirAcesso } from "@/lib/auth/sessao";
import { devoMostrarConvite } from "@/lib/avisos/convite";
import { lerPreferencias } from "@/lib/avisos/consultas";
import { listarInformativos } from "@/lib/informativos/consultas";
import { obterPendencias } from "@/lib/navegacao/pendencias";
import { lerContinuar, lerResumoProgresso } from "@/lib/progresso/consultas";
import { lerComecePorAqui } from "@/lib/trilhas/consultas";
import { CartaoComecePorAqui } from "@/components/CartaoComecePorAqui";

export const metadata: Metadata = { title: "Início" };

// Tela inicial (funcionalidade 012): saudação, painel de atenção e informativos recentes. Os acessos que eram botões aqui
// agora estão na navegação principal, nas abas e no menu da pessoa (contracts/navegacao.md §5). As contagens do painel são as
// MESMAS que o casco pede (`obterPendencias` usa `cache`: uma só ida ao banco por requisição) e partem junto com a lista.
export default async function PaginaInicio() {
  const perfil = await exigirAcesso("/inicio");
  // Conta aprovada sem sexo ou telefone: a tela "Complete seu cadastro" aparece aqui, a menos que a pessoa tenha tocado "Agora não" nesta
  // sessão. Nenhuma outra tela exige isso (RF-020): ler escalas, informativos e estudos nunca é bloqueado.
  if (!perfil.cadastro_completo && !cadastroAdiado((await cookies()).get(COOKIE_ADIAR_CADASTRO)?.value)) redirect(COMPLETAR_CADASTRO);
  const [pendencias, informativos, avisos, progresso, continuar, comecePorAqui] = await Promise.all([
    obterPendencias(perfil.papel, perfil.lidera),
    listarInformativos({ limite: LIMITE_INFORMATIVOS_INICIO }),
    // Falha ao ler as preferências nunca derruba a tela inicial: o convite só não aparece.
    lerPreferencias().catch(() => null),
    // Idem para o progresso dos estudos (feature 017): sem o resumo, o cartão simplesmente não aparece.
    lerResumoProgresso().catch(() => null),
    lerContinuar().catch(() => null),
    // Trilhas (019): o cartão "Comece por aqui" (só para quem ainda não concluiu a trilha marcada). Falha vira "sem cartão".
    lerComecePorAqui(),
  ]);
  const convidar = avisos !== null && devoMostrarConvite({ temAparelho: avisos.tem_aparelho, recusado: avisos.convite.recusado, dispensadoEm: avisos.convite.dispensado_em }, new Date());

  return (
    <>
      <h1 className="text-2xl font-bold">Olá, {perfil.nome}!</h1>
      <PainelDeAtencao pendencias={pendencias} contexto={{ papel: perfil.papel, lidera: perfil.lidera }} />
      {convidar && <ConviteAvisos />}
      {comecePorAqui && (
        <CartaoComecePorAqui
          id={comecePorAqui.id}
          versao={comecePorAqui.versao}
          nome={comecePorAqui.nome}
          descricao={comecePorAqui.descricao}
          disponiveis={comecePorAqui.disponiveis}
          concluidos={comecePorAqui.concluidos}
        />
      )}
      {progresso && <ResumoProgresso total={progresso.total} concluidos={progresso.concluidos} continuar={continuar} linkMeuProgresso titulo="Seus estudos" comNota={false} />}
      <SecaoInformativosInicio itens={informativos.itens} />
    </>
  );
}
