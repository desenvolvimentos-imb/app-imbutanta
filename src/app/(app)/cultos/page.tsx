import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { MensagemAtencao } from "@/components/MensagemErro";
import { classesBotao } from "@/components/estilos-botao";
import { textoDaData } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { pendenciasCultos } from "@/lib/cultos/consultas";
import type { CultoComPendencias, PendenciaDaEquipe } from "@/lib/cultos/tipos";
import { formatarHorario } from "@/lib/escalas/datas";

export const metadata: Metadata = { title: "Organizar cultos" };

function textoDaPendencia(e: PendenciaDaEquipe): string {
  if (e.sem_escala) return "sem escala publicada";
  const partes: string[] = [];
  if (e.vagas_vazias > 0) partes.push(`${e.vagas_vazias} ${e.vagas_vazias === 1 ? "vaga vazia" : "vagas vazias"}`);
  if (e.sem_resposta > 0) partes.push(`${e.sem_resposta} ${e.sem_resposta === 1 ? "resposta pendente" : "respostas pendentes"}`);
  return partes.join(", ");
}

/** O que falta na folha: "Falta na folha: ordem do culto, quem prega, músicas". */
function faltaNaFolha(c: CultoComPendencias): string {
  return [c.sem_ordem && "ordem do culto", c.sem_pregador && "quem prega", c.sem_musicas && "músicas"].filter(Boolean).join(", ");
}

// O que ainda falta nos próximos cultos (031, FR-024): só para administradores e o ministério responsável.
export default async function PaginaOrganizarCultos() {
  const perfil = await exigirAcesso("/agenda");
  const cultos = await pendenciasCultos();
  if (cultos === null) notFound();

  return (
    <>
      <h1 className="text-[28px] leading-tight">Organizar cultos</h1>
      <p className="text-base text-tinta-suave">O que falta nos cultos das próximas cinco semanas.</p>
      {cultos.length > 0 && cultos.every((c) => c.total_equipes === 0) && (
        <MensagemAtencao texto={perfil.papel === "administrador" ? "Nenhum ministério está marcado como equipe do culto, então as escalas não entram nesta conferência. Marque em “Equipes e responsável”, no fim desta tela." : "Nenhum ministério está marcado como equipe do culto. Peça a um administrador para marcar."} />
      )}
      {cultos.length === 0 ? (
        <EstadoVazio icone="calendario" titulo="Nenhum culto marcado." texto="Os cultos da agenda aparecem aqui." />
      ) : (
        <ul className={CLASSES_LINHAS}>
          {cultos.map((c) => (
            <li key={c.ocorrencia_id} className="flex flex-col gap-1 px-4 py-3" data-testid="culto-pendencias">
              <Link href={`/cultos/${c.ocorrencia_id}`} className="inline-flex min-h-11 w-fit items-center text-base font-extrabold text-marca underline focus-visible:outline-3 focus-visible:outline-marca">
                {c.titulo}
              </Link>
              <p className="-mt-2 text-[13px] text-tinta-suave">
                {textoDaData(c.data)}{c.hora_inicio ? ` · ${formatarHorario(c.hora_inicio)}` : ""}
              </p>
              {c.equipes.length === 0 && !faltaNaFolha(c) ? (
                c.total_equipes > 0 && <p><Etiqueta tom="sucesso" icone="confirmar">Sem pendências</Etiqueta></p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {faltaNaFolha(c) && <li className="text-[15px]"><span className="font-bold">Falta na folha:</span> {faltaNaFolha(c)}</li>}
                  {c.equipes.map((e) => (
                    <li key={e.ministerio_id} className="text-[15px]">
                      <span className="font-bold">{e.nome}:</span> {textoDaPendencia(e)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Mais sobre os cultos" className="flex flex-wrap items-center justify-center gap-x-6">
        <Link href="/cultos/modelos" className={`${classesBotao("link")} inline-flex items-center`}>Modelos de culto</Link>
        <Link href="/musicas" className={`${classesBotao("link")} inline-flex items-center`}>Músicas</Link>
        {perfil.papel === "administrador" && (
          <Link href="/cultos/configuracao" className={`${classesBotao("link")} inline-flex items-center`}>Equipes e responsável</Link>
        )}
      </nav>
    </>
  );
}
