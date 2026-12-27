// A leitura da folha na página do culto (032 a 034): pregação, ordem e músicas. Componentes de servidor.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { duracaoTotal, horariosDosMomentos, temPregacao, textoDaDuracao, type Momento, type Pregacao } from "@/lib/cultos/folha";
import { tomNoCulto, type MusicaDoCulto } from "@/lib/musicas/tipos";

const TITULO = "font-titulo text-xl font-extrabold text-tinta";
const VAZIO = "text-base text-tinta-suave";

export function SecaoPregacao({ pregacao }: { pregacao: Pregacao }) {
  const linhas: [string, React.ReactNode][] = [
    ["Quem prega", pregacao.pregador],
    ["Tema", pregacao.tema && <TextoCampo texto={pregacao.tema} />],
    ["Texto bíblico", pregacao.texto_base && <TextoCampo texto={pregacao.texto_base} />],
    ["Série", pregacao.serie],
  ];
  return (
    <section aria-labelledby="titulo-pregacao" className="flex flex-col gap-3">
      <h2 id="titulo-pregacao" className={TITULO}>Pregação</h2>
      {temPregacao(pregacao) ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
          {linhas.filter(([, valor]) => valor).map(([rotulo, valor]) => (
            <div key={rotulo} className="contents">
              <dt className="font-bold">{rotulo}</dt>
              <dd className="break-words">{valor}</dd>
            </div>
          ))}
        </dl>
      ) : <p className={VAZIO}>Ainda não definida.</p>}
    </section>
  );
}

export function SecaoOrdem({ momentos, musicas, horaInicio, children }: { momentos: Momento[]; musicas: MusicaDoCulto[]; horaInicio: string | null; children?: React.ReactNode }) {
  const horarios = horariosDosMomentos(horaInicio, momentos);
  const total = duracaoTotal(momentos);
  return (
    <section aria-labelledby="titulo-ordem" className="flex flex-col gap-3">
      <h2 id="titulo-ordem" className={TITULO}>Ordem do culto</h2>
      {momentos.length === 0 ? <p className={VAZIO}>Ainda não montada.</p> : (
        <ol className={CLASSES_LINHAS} data-testid="ordem-do-culto">
          {momentos.map((m, i) => (
            <li key={m.id} className="flex gap-3 px-4 py-3 text-base">
              <span className="w-12 shrink-0 font-bold tabular-nums text-tinta-suave">{horarios[i] ?? `${i + 1}.`}</span>
              <div className="min-w-0 flex-1">
                <p className="break-words">
                  <span className="font-extrabold">{m.titulo}</span>
                  {m.duracao_min && <span className="text-tinta-suave"> · {textoDaDuracao(m.duracao_min)}</span>}
                </p>
                {m.responsavel && <p className="break-words">{m.responsavel}</p>}
                {musicas.filter((x) => x.momento_id === m.id).map((x) => (
                  <p key={x.id} className="break-words text-tinta-suave">Música: {x.titulo}{tomNoCulto(x) ? ` (${tomNoCulto(x)})` : ""}</p>
                ))}
                {m.observacao && <p className="break-words text-[15px] text-tinta-suave"><TextoCampo texto={m.observacao} /></p>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {total > 0 && <p className="text-[15px] text-tinta-suave">Duração prevista: {textoDaDuracao(total)}{momentos.some((m) => !m.duracao_min) ? ", sem contar os momentos sem duração" : ""}.</p>}
      {children}
    </section>
  );
}

export function SecaoMusicas({ musicas, children }: { musicas: MusicaDoCulto[]; children?: React.ReactNode }) {
  return (
    <section aria-labelledby="titulo-musicas" className="flex flex-col gap-3">
      <h2 id="titulo-musicas" className={TITULO}>Músicas</h2>
      {musicas.length === 0 ? <p className={VAZIO}>Ainda não escolhidas.</p> : (
        <ol className={CLASSES_LINHAS} data-testid="musicas-do-culto">
          {musicas.map((m, i) => (
            <li key={m.id} className="flex flex-col px-4 py-3 text-base">
              <p className="break-words"><span className="font-extrabold">{i + 1}. {m.titulo}</span>{m.autor && <span className="text-tinta-suave"> · {m.autor}</span>}</p>
              <p className="flex flex-wrap items-center gap-x-4">
                {tomNoCulto(m) && <span>Tom: <strong>{tomNoCulto(m)}</strong></span>}
                {m.link && (
                  <a href={m.link} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Abrir o link de ${m.titulo}`} className="inline-flex min-h-11 items-center text-marca underline">
                    Abrir link
                  </a>
                )}
              </p>
              {m.observacao && <p className="break-words text-[15px] text-tinta-suave"><TextoCampo texto={m.observacao} /></p>}
            </li>
          ))}
        </ol>
      )}
      {children}
    </section>
  );
}
