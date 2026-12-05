import type { Metadata } from "next";
import { LIMITE_INFORMATIVOS_INICIO, SecaoInformativosInicio } from "@/components/SecaoInformativosInicio";
import { PainelDeAtencao } from "@/components/PainelDeAtencao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarInformativos } from "@/lib/informativos/consultas";
import { obterPendencias } from "@/lib/navegacao/pendencias";

export const metadata: Metadata = { title: "Início" };

// Tela inicial (funcionalidade 012): saudação, painel de atenção e informativos recentes. Os acessos que eram botões aqui
// agora estão na navegação principal, nas abas e no menu da pessoa (contracts/navegacao.md §5). As contagens do painel são as
// MESMAS que o casco pede (`obterPendencias` usa `cache`: uma só ida ao banco por requisição) e partem junto com a lista.
export default async function PaginaInicio() {
  const perfil = await exigirAcesso("/inicio");
  const [pendencias, informativos] = await Promise.all([
    obterPendencias(perfil.papel, perfil.lidera),
    listarInformativos({ limite: LIMITE_INFORMATIVOS_INICIO }),
  ]);

  return (
    <>
      <h1 className="text-2xl font-bold">Olá, {perfil.nome}!</h1>
      <PainelDeAtencao pendencias={pendencias} contexto={{ papel: perfil.papel, lidera: perfil.lidera }} />
      <SecaoInformativosInicio itens={informativos.itens} />
    </>
  );
}
