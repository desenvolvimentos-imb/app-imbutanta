// A folha para imprimir ou salvar em PDF (034): preto no branco, pensada para caber em uma página A4.
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { textoDaData, textoDoHorario } from "@/lib/agenda/formatar";
import { horariosDosMomentos, temPregacao, textoDaDuracao, type Folha } from "@/lib/cultos/folha";
import type { PaginaDoCulto } from "@/lib/cultos/tipos";
import { tomNoCulto, type MusicaDoCulto } from "@/lib/musicas/tipos";

const TITULO = "border-b border-current pb-0.5 text-base font-bold";
const CELULA = "border-b border-current/40 py-1 pr-3 text-left align-top";
const nomeDaMusica = (m: MusicaDoCulto) => `${m.titulo}${tomNoCulto(m) ? ` (${tomNoCulto(m)})` : ""}`;

export function ImpressaoFolha({ pagina, folha, musicas }: { pagina: PaginaDoCulto; folha: Folha; musicas: MusicaDoCulto[] }) {
  const { culto, observacoes } = pagina;
  const { pregacao, momentos } = folha;
  const horarios = horariosDosMomentos(culto.hora_inicio, momentos);
  const temHorario = horarios.some(Boolean);
  const equipes = pagina.equipes.filter((e) => e.situacao === "definida" && e.pessoas.length > 0);
  return (
    <div className="mx-auto flex w-full max-w-none flex-col gap-4 p-4 text-sm leading-snug print:p-0">
      <header className="flex flex-col gap-1">
        <h1 className="break-words text-xl font-bold">{culto.titulo}{culto.cancelada ? " (cancelado)" : ""}</h1>
        <p className="text-base">{[textoDaData(culto.data), textoDoHorario(culto), culto.local].filter(Boolean).join(" · ")}</p>
        <div className="mt-2 print:hidden"><BotaoImprimir /></div>
      </header>

      {temPregacao(pregacao) && (
        <section className="break-inside-avoid">
          <h2 className={TITULO}>Pregação</h2>
          <p className="pt-1">
            {([["Quem prega", pregacao.pregador], ["Tema", pregacao.tema], ["Texto bíblico", pregacao.texto_base], ["Série", pregacao.serie]] as const)
              .filter(([, v]) => v).map(([r, v]) => <span key={r} className="mr-5 inline-block"><strong>{r}:</strong> {v}</span>)}
          </p>
        </section>
      )}

      {momentos.length > 0 && (
        <section>
          <h2 id="ordem-impressa" className={TITULO}>Ordem do culto</h2>
          <table aria-labelledby="ordem-impressa" className="w-full border-collapse">
            <thead>
              <tr>
                <th scope="col" className={CELULA}>{temHorario ? "Hora" : "Nº"}</th>
                <th scope="col" className={CELULA}>Momento</th>
                <th scope="col" className={CELULA}>Responsável</th>
              </tr>
            </thead>
            <tbody>
              {momentos.map((m, i) => (
                <tr key={m.id} className="break-inside-avoid">
                  <td className={`${CELULA} w-14 tabular-nums`}>{temHorario ? horarios[i] : i + 1}</td>
                  <td className={CELULA}>
                    <strong>{m.titulo}</strong>{m.duracao_min ? ` (${textoDaDuracao(m.duracao_min)})` : ""}
                    {musicas.filter((x) => x.momento_id === m.id).map((x) => <span key={x.id} className="block">Música: {nomeDaMusica(x)}</span>)}
                    {m.observacao && <span className="block italic">{m.observacao}</span>}
                  </td>
                  <td className={CELULA}>{m.responsavel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {musicas.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className={TITULO}>Músicas</h2>
          <ol className="list-inside list-decimal pt-1">
            {musicas.map((m) => <li key={m.id}>{nomeDaMusica(m)}{m.autor ? ` · ${m.autor}` : ""}{m.observacao ? ` · ${m.observacao}` : ""}</li>)}
          </ol>
        </section>
      )}

      {equipes.length > 0 && (
        <section>
          <h2 className={TITULO}>Equipes</h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 pt-1">
            {equipes.map((e) => (
              <li key={e.ministerio_id} className="break-inside-avoid">
                <strong>{e.nome}</strong>
                {e.pessoas.map((p, i) => <span key={i} className="block">{p.nome} · {p.funcoes.join(", ")}</span>)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {observacoes && (
        <section className="break-inside-avoid">
          <h2 className={TITULO}>Observações para a equipe</h2>
          <p className="whitespace-pre-wrap break-words pt-1">{observacoes}</p>
        </section>
      )}
    </div>
  );
}
