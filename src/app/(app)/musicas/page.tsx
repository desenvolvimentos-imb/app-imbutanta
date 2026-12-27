import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASSES_LINHA, CLASSES_LINHAS } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { CampoDeBusca } from "@/components/CampoDeBusca";
import { classesBotao } from "@/components/estilos-botao";
import { dataCurta } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarMusicas } from "@/lib/musicas/consultas";
import { textoDoUso } from "@/lib/musicas/tipos";

export const metadata: Metadata = { title: "Músicas" };

const PASSO = 30;

// A biblioteca de músicas (033): leem o Louvor e quem organiza cultos; cadastram os líderes do Louvor e os administradores.
export default async function PaginaMusicas({ searchParams }: { searchParams: Promise<{ busca?: string; arquivadas?: string; limite?: string }> }) {
  await exigirAcesso("/agenda");
  const sp = await searchParams;
  const busca = (sp.busca ?? "").slice(0, 80);
  const arquivadas = sp.arquivadas === "1";
  const limite = Math.min(Math.max(Number(sp.limite) || PASSO, PASSO), 2000);
  const biblioteca = await listarMusicas(busca, arquivadas, limite);
  if (!biblioteca) notFound();
  const endereco = (mudar: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ busca, arquivadas: arquivadas ? "1" : "", ...mudar }).filter(([, v]) => v));
    return p.size ? `/musicas?${p}` : "/musicas";
  };
  return (
    <>
      <h1 className="text-[28px] leading-tight">{arquivadas ? "Músicas arquivadas" : "Músicas"}</h1>
      {biblioteca.cuido && !arquivadas && <Link href="/musicas/nova" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>Nova música</Link>}
      <form method="get" role="search" aria-label="Buscar músicas">
        {arquivadas && <input type="hidden" name="arquivadas" value="1" />}
        <CampoDeBusca id="busca" nome="busca" rotulo="Buscar por título ou autor" dica="Buscar música" valor={busca} maximo={80} />
      </form>
      {biblioteca.itens.length === 0 ? (
        <EstadoVazio icone="tocar" titulo={busca ? "Nenhuma música encontrada." : arquivadas ? "Nenhuma música arquivada." : "A biblioteca está vazia."}
                     texto={busca ? "Tente outra parte do título ou do autor." : arquivadas ? undefined : biblioteca.cuido ? "Cadastre a primeira música." : "Os líderes do Louvor cadastram as músicas."} />
      ) : (
        <ul className={CLASSES_LINHAS} aria-label="Músicas">
          {biblioteca.itens.map((m) => (
            <li key={m.id}>
              <Link href={`/musicas/${m.id}`} className={`${CLASSES_LINHA} flex-col !items-start !gap-0.5`}>
                <span className="break-words font-bold text-marca">{m.titulo}</span>
                <span className="break-words text-[13px] text-tinta-suave">
                  {[m.autor, m.tom && `Tom ${m.tom}`, m.ultima && `Última vez: ${dataCurta(m.ultima)}`, textoDoUso(m), m.proxima && `Marcada para ${dataCurta(m.proxima)}`].filter(Boolean).join(" · ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {biblioteca.total > biblioteca.itens.length && (
        <Link href={endereco({ limite: String(limite + PASSO) })} scroll={false} className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}>Mostrar mais</Link>
      )}
      <Link href={arquivadas ? "/musicas" : "/musicas?arquivadas=1"} className={`${classesBotao("link")} inline-flex items-center self-center`}>
        {arquivadas ? "Voltar para a biblioteca" : "Ver músicas arquivadas"}
      </Link>
    </>
  );
}
