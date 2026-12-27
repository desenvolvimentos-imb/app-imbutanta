import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { BotaoArquivarMusica, FormularioMusica } from "@/components/cultos/FormularioMusica";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { textoDaData } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerMusica } from "@/lib/musicas/consultas";

export const metadata: Metadata = { title: "Música" };

// Uma música (033): dados, em que cultos foi usada e, para quem cuida da biblioteca, a edição.
export default async function PaginaMusica({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/agenda");
  const musica = await lerMusica((await params).id);
  if (!musica) notFound();
  return (
    <LeituraComLateral lateral={musica.cuido ? <BotaoArquivarMusica id={musica.id} arquivada={musica.arquivada} /> : undefined}>
      <div className="flex flex-col gap-1">
        <h1 className="break-words text-[28px] leading-tight">{musica.titulo}</h1>
        <p className="text-tinta-suave">{[musica.autor, musica.tom && `Tom ${musica.tom}`].filter(Boolean).join(" · ")}</p>
        {musica.arquivada && <p><Etiqueta tom="discreta">Arquivada</Etiqueta></p>}
        {musica.link && <a href={musica.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 w-fit items-center text-marca underline">Abrir link</a>}
      </div>
      <section aria-labelledby="titulo-usos" className="flex flex-col gap-3">
        <h2 id="titulo-usos" className="font-titulo text-xl font-extrabold text-tinta">Cultos com esta música</h2>
        {musica.usos.length === 0 ? <p className="text-base text-tinta-suave">Ainda não foi usada.</p> : (
          <ul className={CLASSES_LINHAS}>
            {musica.usos.map((u, i) => (
              <li key={i} className="px-4 py-3 text-base">
                {u.pode_ver ? <Link href={`/cultos/${u.ocorrencia_id}`} className="font-bold text-marca underline">{textoDaData(u.data)}</Link> : <span className="font-bold">{textoDaData(u.data)}</span>}
                <span className="text-tinta-suave"> · {u.titulo}{u.tom ? ` · Tom ${u.tom}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {musica.cuido && (
        <section aria-labelledby="titulo-editar" className="flex flex-col gap-3">
          <h2 id="titulo-editar" className="font-titulo text-xl font-extrabold text-tinta">Editar</h2>
          <FormularioMusica musica={musica} />
        </section>
      )}
    </LeituraComLateral>
  );
}
