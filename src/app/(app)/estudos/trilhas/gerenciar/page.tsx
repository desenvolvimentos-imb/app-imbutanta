import type { Metadata } from "next";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ErroConsultaTrilhas, listarEscoposParaTrilha, listarTrilhasDaGestao, type TrilhaLista } from "@/lib/trilhas/consultas";
import { MAX_PASSOS, MAX_TRILHAS_POR_ESCOPO } from "@/lib/trilhas/limites";
import { textoTrilha } from "@/lib/trilhas/texto";

export const metadata: Metadata = { title: "Gerenciar trilhas" };

const SITUACOES = { rascunho: "Rascunho", publicado: "Publicado", arquivado: "Arquivado" } as const;
const AVISOS: Record<string, string> = { excluida: "Pronto: a trilha foi excluída. Os estudos e as conclusões continuam." };

// Gestão de trilhas (feature 019): tudo o que a pessoa gerencia, em qualquer situação. O banco limita ao escopo dela (administrador: tudo; líder: o ministério).
export default async function PaginaGerenciarTrilhas({ searchParams }: { searchParams: Promise<{ aviso?: string }> }) {
  await exigirAcesso("/estudos/trilhas/gerenciar");
  const { aviso } = await searchParams;
  let trilhas: TrilhaLista[] = [];
  let escopos: { id: string; nome: string }[] = [];
  let falhou = false;
  try {
    [trilhas, escopos] = await Promise.all([listarTrilhasDaGestao(), listarEscoposParaTrilha()]);
  } catch (e) {
    if (!(e instanceof ErroConsultaTrilhas)) throw e;
    falhou = true;
  }
  const nomeDoEscopo = (t: TrilhaLista) => (t.ministerio_id === null ? "Da igreja" : (escopos.find((m) => m.id === t.ministerio_id)?.nome ?? "Ministério"));
  return (
    <>
      <h1 className="text-2xl font-bold">Gerenciar trilhas</h1>
      <p className="max-w-prose text-base text-slate-800">
        Até {MAX_TRILHAS_POR_ESCOPO} trilhas para a igreja e para cada ministério, com até {MAX_PASSOS} passos cada. Trilha nova nasce como rascunho.
      </p>
      <div className="max-w-prose">
        <Link href="/estudos/trilhas/gerenciar/novo" className={classesBotao("primario")}>
          Nova trilha
        </Link>
      </div>
      <MensagemInfo texto={AVISOS[aviso ?? ""]} />
      <MensagemErro texto={falhou ? "Não foi possível carregar as trilhas agora. Tente de novo em instantes." : undefined} />
      {!falhou &&
        (trilhas.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">Você ainda não tem trilhas. Crie a primeira.</p>
        ) : (
          <GradeDeCartoes rotulo="Trilhas que você gerencia">
            {trilhas.map((t) => {
              const texto = textoTrilha({ disponiveis: t.disponiveis, concluidos: 0 });
              return (
                <li key={t.id}>
                  <Link
                    href={`/estudos/trilhas/gerenciar/${t.id}`}
                    data-testid="trilha-gestao"
                    className="flex h-full flex-col gap-2 rounded-lg border-2 border-slate-300 p-4 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
                  >
                    <span className="break-words text-lg font-semibold text-blue-950">{t.nome}</span>
                    <span className="text-sm text-slate-700">
                      {nomeDoEscopo(t)} · <strong>{SITUACOES[t.situacao]}</strong>
                      {t.comece_por_aqui ? " · ★ Comece por aqui" : ""}
                    </span>
                    <span className="text-sm text-slate-700">{texto.passos}</span>
                  </Link>
                </li>
              );
            })}
          </GradeDeCartoes>
        ))}
    </>
  );
}
