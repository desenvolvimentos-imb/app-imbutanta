// O mês inteiro numa tabela (037): datas nas colunas, funções nas linhas. No celular, uma linha por culto que abre e mostra as funções (só CSS troca
// uma pela outra). Quem gere toca no nome para trocar; quem participa só lê.
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { BotaoDaVaga } from "@/components/louvor/TrocaDePessoa";
import { dataCurta } from "@/lib/louvor/mes";
import { faltaAlguem, linhasDaTabela, situacaoDoCulto, type EscalaNaTela, type VagaNaTela } from "@/lib/louvor/mes-na-tela";
import { comVolta } from "@/lib/navegacao/volta";

const diaDaSemana = (data: string, estilo: "short" | "long") =>
  new Intl.DateTimeFormat("pt-BR", { weekday: estilo, timeZone: "UTC" }).format(new Date(`${data}T12:00:00Z`)).replace(".", "").replace("-feira", "");

type Props = { ministerioId: string; escalas: EscalaNaTela[]; gere: boolean; hoje: string; /** Ocorrência do culto que já vem aberta no celular (quem volta das músicas). */ cultoPedido?: string; /** Quem está lendo: vê em quais cultos serve. */ pessoaId: string };

const TOQUE = "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-marca";

export function TabelaDoMes({ ministerioId, escalas, gere, hoje, cultoPedido, pessoaId }: Props) {
  const linhas = linhasDaTabela(escalas);
  const temMusicas = escalas.some((e) => e.musicas);
  const podeTrocar = (e: EscalaNaTela) => gere && e.data >= hoje;

  const nome = (v: VagaNaTela, opcional: boolean) =>
    v.pessoa_id === null
      ? opcional
        ? <span className="text-tinta-suave"><span aria-hidden="true">–</span><span className="sr-only">Vazio (opcional)</span></span>
        : <span className={gere ? "font-bold text-atencao-texto" : "text-tinta-suave"}>Falta</span>
      : <span className={`break-words ${!gere && v.pessoa_id === pessoaId ? "font-bold text-marca" : ""}`}>{v.pessoa}{v.recusou && <span className="block text-sm font-bold text-atencao-texto">Não vai poder</span>}</span>;

  const celula = (e: EscalaNaTela, v: VagaNaTela, rotuloDaLinha: string, opcional: boolean, className: string) =>
    podeTrocar(e) ? (
      <BotaoDaVaga className={`${className} ${TOQUE} hover:bg-marca-clara`} vaga={{
        escalaId: e.id, vagaId: v.id, funcaoId: v.funcao_id, rotulo: v.rotulo, nome: rotuloDaLinha, dia: `${diaDaSemana(e.data, "long")} ${dataCurta(e.data)}`, pessoa: v.pessoa,
      }}>{nome(v, opcional)}</BotaoDaVaga>
    ) : <span className={className}>{nome(v, opcional)}</span>;

  const musicas = (e: EscalaNaTela, className: string) => {
    if (!e.musicas) return null;
    const { quantas, edito } = e.musicas;
    const texto = quantas > 0 ? `${quantas} ${quantas === 1 ? "escolhida" : "escolhidas"}` : edito ? "Escolher" : "–";
    if (!edito) return <span className={`${className} text-tinta-suave`}>{texto}</span>;
    return (
      <Link href={comVolta(`/cultos/${e.ocorrencia_id}/musicas`, ministerioId)} aria-label={`Músicas de ${dataCurta(e.data)}: ${texto}`}
            className={`${className} ${TOQUE} font-bold text-marca underline underline-offset-4 hover:bg-marca-clara`}>{texto}</Link>
    );
  };
  const folha = (e: EscalaNaTela) => comVolta(`/cultos/${e.ocorrencia_id}`, ministerioId);
  const avisoDoCulto = (e: EscalaNaTela) => (e.culto_cancelado ? <Etiqueta tom="erro" icone="fechar">Culto cancelado</Etiqueta> : null);

  return (
    <>
      <div className="hidden overflow-x-auto rounded-cartao border border-borda bg-superficie lg:block">
        <table className="w-full border-collapse text-left text-[15px]" data-testid="tabela-do-mes">
          <caption className="sr-only">Escalas do mês: datas nas colunas e funções nas linhas</caption>
          <thead>
            <tr className="border-b border-borda">
              <th scope="col" className="sticky left-0 z-10 bg-superficie px-4 py-3"><span className="sr-only">Função</span></th>
              {escalas.map((e) => (
                <th key={e.id} scope="col" className="min-w-32 px-1 py-1 align-top font-titulo text-base font-extrabold">
                  <Link href={`/ministerios/${ministerioId}/escalas/${e.id}`} className={`flex min-h-11 flex-col justify-center rounded-controle px-2 hover:bg-fundo ${TOQUE}`}>
                    <span><span className="font-bold text-tinta-suave">{diaDaSemana(e.data, "short")}</span> {e.data.slice(8)}</span>
                    {avisoDoCulto(e)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.nome} className="border-b border-linha-suave last:border-0">
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-superficie px-4 py-1 font-bold">{l.nome}</th>
                {l.vagas.map((v, i) => (
                  <td key={escalas[i].id} className={`px-1 py-0.5 align-middle ${v && gere && !l.opcional && faltaAlguem(v) ? "bg-atencao-fundo" : ""}`}>
                    {v && celula(escalas[i], v, l.nome, l.opcional, "flex min-h-11 w-full items-center rounded-controle px-2 text-left")}
                  </td>
                ))}
              </tr>
            ))}
            {temMusicas && (
              <tr className="border-t border-borda">
                <th scope="row" className="sticky left-0 z-10 bg-superficie px-4 py-1 font-bold">Músicas</th>
                {escalas.map((e) => <td key={e.id} className="px-1 py-0.5">{musicas(e, "flex min-h-11 items-center rounded-controle px-2")}</td>)}
              </tr>
            )}
            {escalas.some((e) => e.ve_folha) && (
              <tr className="border-t border-linha-suave">
                <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-superficie px-4 py-1 font-bold">Folha do culto</th>
                {escalas.map((e) => (
                  <td key={e.id} className="px-1 py-0.5">
                    {e.ve_folha && <Link href={folha(e)} aria-label={`Ver a folha do culto de ${dataCurta(e.data)}`}
                                         className={`flex min-h-11 items-center rounded-controle px-2 ${TOQUE} font-bold text-marca underline underline-offset-4 hover:bg-marca-clara`}>Ver</Link>}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 lg:hidden" data-testid="cultos-do-mes">
        {escalas.map((e, i) => {
          const s = situacaoDoCulto(e);
          const sirvo = gere ? [] : linhas.filter((l) => l.vagas[i]?.pessoa_id === pessoaId).map((l) => l.nome);
          return (
            <li key={e.id} className="overflow-hidden rounded-cartao border border-borda bg-superficie">
              <details className="group" open={cultoPedido !== undefined && e.ocorrencia_id === cultoPedido}>
                <summary className={`flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-fundo ${TOQUE} [&::-webkit-details-marker]:hidden`}>
                  <span role="heading" aria-level={3} className="min-w-0 flex-1 font-titulo text-[17px] font-extrabold first-letter:uppercase">{diaDaSemana(e.data, "long")}, {dataCurta(e.data)}</span>
                  {avisoDoCulto(e) ?? (gere && <Etiqueta tom={s.tom} icone={s.tom === "sucesso" ? "confirmar" : undefined}>{s.texto}</Etiqueta>)}
                  {sirvo.length > 0 && !e.culto_cancelado && <Etiqueta>Você: {sirvo.join(" e ")}</Etiqueta>}
                  <Icone nome="seta" tamanho={20} className="rotate-90 text-tinta-suave group-open:-rotate-90" />
                </summary>
                <dl className="border-t border-linha-suave pb-1">
                  {linhas.map((l) => {
                    const v = l.vagas[i];
                    return v && (
                      <div key={l.nome} className="flex items-center gap-2 border-b border-linha-suave px-4 last:border-0">
                        <dt className="w-28 shrink-0 text-base font-bold">{l.nome}</dt>
                        <dd className="min-w-0 flex-1">{celula(e, v, l.nome, l.opcional, "flex min-h-11 w-full items-center rounded-controle px-2 text-left text-base")}</dd>
                      </div>
                    );
                  })}
                  {e.musicas && (
                    <div className="flex items-center gap-2 px-4">
                      <dt className="w-28 shrink-0 text-base font-bold">Músicas</dt>
                      <dd className="min-w-0 flex-1">{musicas(e, "flex min-h-11 items-center rounded-controle px-2 text-base")}</dd>
                    </div>
                  )}
                </dl>
                <Link href={`/ministerios/${ministerioId}/escalas/${e.id}`} className={`flex min-h-12 items-center border-t border-linha-suave px-4 text-base font-bold text-marca hover:bg-fundo ${TOQUE}`}>Abrir a escala</Link>
                {e.ve_folha && <Link href={folha(e)} className={`flex min-h-12 items-center border-t border-linha-suave px-4 text-base font-bold text-marca hover:bg-fundo ${TOQUE}`}>Ver a folha do culto</Link>}
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
}
