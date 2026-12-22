import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { classesBotao } from "@/components/estilos-botao";
import { textoDaData } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { pendenciasCultos } from "@/lib/cultos/consultas";
import type { PendenciaDaEquipe } from "@/lib/cultos/tipos";
import { formatarHorario } from "@/lib/escalas/datas";

export const metadata: Metadata = { title: "Organizar cultos" };

function textoDaPendencia(e: PendenciaDaEquipe): string {
  if (e.sem_escala) return "sem escala publicada";
  const partes: string[] = [];
  if (e.vagas_vazias > 0) partes.push(`${e.vagas_vazias} ${e.vagas_vazias === 1 ? "vaga vazia" : "vagas vazias"}`);
  if (e.sem_resposta > 0) partes.push(`${e.sem_resposta} ${e.sem_resposta === 1 ? "resposta pendente" : "respostas pendentes"}`);
  return partes.join(", ");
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
      {perfil.papel === "administrador" && (
        <Link href="/cultos/configuracao" className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}>
          Equipes e responsável
        </Link>
      )}
      {cultos.length === 0 ? (
        <EstadoVazio icone="calendario" titulo="Nenhum culto marcado." texto="Os cultos da agenda aparecem aqui." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {cultos.map((c) => (
            <li key={c.ocorrencia_id} className={`${classesCartao("padrao")} flex flex-col gap-2`} data-testid="culto-pendencias">
              <Link href={`/cultos/${c.ocorrencia_id}`} className="font-titulo text-lg font-extrabold text-marca underline">
                {c.titulo}
              </Link>
              <p className="text-[15px] text-tinta-suave">
                {textoDaData(c.data)}{c.hora_inicio ? ` · ${formatarHorario(c.hora_inicio)}` : ""}
              </p>
              {c.equipes.length === 0 ? (
                <p><Etiqueta tom="sucesso" icone="confirmar">Sem pendências</Etiqueta></p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {c.equipes.map((e) => (
                    <li key={e.ministerio_id} className="text-base">
                      <span className="font-bold">{e.nome}:</span> {textoDaPendencia(e)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
