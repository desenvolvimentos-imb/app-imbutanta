import type { Metadata } from "next";
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { SeletorDeGestao } from "@/components/SeletorDeGestao";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ErroConsultaTrilhas, listarEscoposParaTrilha, listarTrilhasDaGestao, type TrilhaLista } from "@/lib/trilhas/consultas";
import { MAX_PASSOS, MAX_TRILHAS_POR_ESCOPO } from "@/lib/trilhas/limites";
import { textoTrilha } from "@/lib/trilhas/texto";

export const metadata: Metadata = { title: "Gerenciar trilhas" };

const SITUACOES: Record<string, { texto: string; tom: TomEtiqueta; icone: NomeDoIcone }> = {
  rascunho: { texto: "Rascunho", tom: "neutra", icone: "informacao" },
  publicado: { texto: "Publicado", tom: "sucesso", icone: "confirmar" },
  arquivado: { texto: "Arquivado", tom: "atencao", icone: "relogio" },
};
const ALERTAS: Record<string, string> = { excluida: "Pronto: a trilha foi excluída. Os estudos e as conclusões continuam." };

// Gestão de trilhas (feature 019): tudo o que a pessoa gerencia, em qualquer situação. O banco limita ao escopo dela (administrador: tudo; líder: o ministério).
export default async function PaginaGerenciarTrilhas({ searchParams }: { searchParams: Promise<{ alerta?: string }> }) {
  await exigirAcesso("/estudos/trilhas/gerenciar");
  const { alerta } = await searchParams;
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
      <h1 className="text-[28px] leading-tight">Gerenciar trilhas</h1>
      <SeletorDeGestao atual="trilhas" />
      <p className="max-w-prose text-base text-tinta-suave">
        Até {MAX_TRILHAS_POR_ESCOPO} trilhas para a igreja e para cada ministério, com até {MAX_PASSOS} passos cada. Trilha nova nasce como rascunho.
      </p>
      <Link href="/estudos/trilhas/gerenciar/novo" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>
        Nova trilha
      </Link>
      <MensagemInfo texto={ALERTAS[alerta ?? ""]} />
      <MensagemErro texto={falhou ? "Não foi possível carregar as trilhas agora. Tente de novo em instantes." : undefined} />
      {!falhou &&
        (trilhas.length === 0 ? (
          <EstadoVazio icone="livro" titulo="Você ainda não tem trilhas. Crie a primeira." texto={"Use o botão \"Nova trilha\" acima."} />
        ) : (
          <GradeDeCartoes rotulo="Trilhas que você gerencia">
            {trilhas.map((t) => {
              const texto = textoTrilha({ disponiveis: t.disponiveis, concluidos: 0 });
              return (
                <li key={t.id}>
                  <Link
                    href={`/estudos/trilhas/gerenciar/${t.id}`}
                    data-testid="trilha-gestao"
                    className={`${classesCartao("padrao")} flex h-full flex-col gap-2 hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}
                  >
                    <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{t.nome}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <Etiqueta tom={SITUACOES[t.situacao].tom} icone={SITUACOES[t.situacao].icone}>
                        {SITUACOES[t.situacao].texto}
                      </Etiqueta>
                      <Etiqueta tom="neutra">{nomeDoEscopo(t)}</Etiqueta>
                      {t.comece_por_aqui && (
                        <Etiqueta tom="atencao" icone="estrela">
                          Comece por aqui
                        </Etiqueta>
                      )}
                    </span>
                    <span className="text-[13px] text-tinta-suave">{texto.passos}</span>
                  </Link>
                </li>
              );
            })}
          </GradeDeCartoes>
        ))}
    </>
  );
}
