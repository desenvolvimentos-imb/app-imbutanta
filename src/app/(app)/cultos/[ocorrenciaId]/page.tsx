import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AcoesDoEvento } from "@/components/AcoesDoEvento";
import { BarraDeReacoes } from "@/components/BarraDeReacoes";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { TextoCampo } from "@/components/biblia/TextoCampo";
import { AvisarEquipe } from "@/components/cultos/AvisarEquipe";
import { SecaoMusicas, SecaoOrdem, SecaoPregacao } from "@/components/cultos/FolhaDoCulto";
import { DetalheDoEvento } from "@/components/DetalheDoEvento";
import { classesBotao } from "@/components/estilos-botao";
import { BotaoDaEquipe, FormularioObservacoes } from "@/components/FormulariosDoCulto";
import { MensagemAtencao } from "@/components/MensagemErro";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { PresencaDoEvento } from "@/components/PresencaDoEvento";
import { buscarOcorrencia, podeGerirEvento, totaisDePresenca, totaisDeReacoes } from "@/lib/agenda/consultas";
import { hojeEmBrasilia } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { contarEscalasDoEvento, lerCulto, lerFolha, lerSituacaoDoAviso } from "@/lib/cultos/consultas";
import type { EquipeDoCulto } from "@/lib/cultos/tipos";
import { lerMusicasDoCulto } from "@/lib/musicas/consultas";

export const metadata: Metadata = { title: "Culto" };

function Equipe({ equipe, culto, organizo }: { equipe: EquipeDoCulto; culto: string; organizo: boolean }) {
  return (
    <li className={`${classesCartao("padrao")} flex flex-col gap-2`} data-testid="equipe-do-culto">
      <h3 className="font-titulo text-lg font-extrabold text-tinta">{equipe.nome}</h3>
      {equipe.situacao === "nao_serve" && <p><Etiqueta tom="discreta">Não serve neste culto</Etiqueta></p>}
      {equipe.situacao === "indefinida" && <p><Etiqueta tom="atencao" icone="relogio">Ainda não definida</Etiqueta></p>}
      {equipe.situacao === "definida" && (
        equipe.pessoas.length === 0 ? (
          <p className="text-base text-tinta-suave">Ninguém na escala.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {equipe.pessoas.map((p, i) => (
              <li key={i} className="text-base">
                <span className={p.eu ? "font-extrabold" : "font-semibold"}>{p.nome}{p.eu ? " (você)" : ""}</span>
                <span className="text-tinta-suave"> · {p.funcoes.join(", ")}</span>
              </li>
            ))}
          </ul>
        )
      )}
      {organizo && equipe.situacao !== "definida" && (
        <BotaoDaEquipe culto={culto} ministerio={equipe.ministerio_id} nome={equipe.nome} serve={equipe.situacao === "nao_serve"} />
      )}
    </li>
  );
}

// A página do culto (031). Só quem serve nele, os líderes das equipes, o ministério responsável e os administradores: o banco devolve nulo para
// os demais, e eles recebem o MESMO 404 de uma tela que não existe (FR-004). O que a agenda já mostrava (reações, presença, gestão) continua aqui.
export default async function PaginaCulto({ params }: { params: Promise<{ ocorrenciaId: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const [pagina, o, folha, musicas] = await Promise.all([lerCulto(ocorrenciaId), buscarOcorrencia(ocorrenciaId), lerFolha(ocorrenciaId), lerMusicasDoCulto(ocorrenciaId)]);
  if (!pagina || !folha || !musicas) notFound();
  const { culto, equipes, organizo, observacoes } = pagina;
  const [aviso, gerencia, reacoes, presencas] = await Promise.all([
    organizo ? lerSituacaoDoAviso(culto.ocorrencia_id) : Promise.resolve(null),
    o ? podeGerirEvento(o.ministerio_id) : Promise.resolve(false),
    o?.permite_reacoes ? totaisDeReacoes(o.ocorrencia_id) : Promise.resolve([]),
    o?.pede_presenca ? totaisDePresenca(o.ocorrencia_id) : Promise.resolve([]),
  ]);

  const escalas = o && gerencia ? await contarEscalasDoEvento(o.evento_id) : 0;

  return (
    <LeituraComLateral
      lateral={
        <>
          {aviso && <AvisarEquipe culto={culto.ocorrencia_id} situacao={aviso.situacao} />}
          <a href={`/cultos/${culto.ocorrencia_id}/imprimir`} target="_blank" rel="noopener" className={classesBotao("secundario")}>
            Imprimir ou salvar em PDF
          </a>
          <a href={`/agenda/${culto.ocorrencia_id}/evento.ics`} className={classesBotao("secundario")} download>
            Adicionar ao meu calendário
          </a>
          {o && gerencia && <AcoesDoEvento o={o} escalas={escalas} />}
        </>
      }
    >
      <DetalheDoEvento o={culto} />
      {culto.cancelada && <MensagemAtencao texto="Culto cancelado." />}

      <SecaoPregacao pregacao={folha.pregacao} />
      <SecaoOrdem momentos={folha.momentos} musicas={musicas.itens} horaInicio={culto.hora_inicio}>
        {organizo && (
          <Link href={`/cultos/${culto.ocorrencia_id}/montar`} className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}>
            {folha.momentos.length ? "Editar ordem e pregação" : "Montar ordem e pregação"}
          </Link>
        )}
      </SecaoOrdem>
      <SecaoMusicas musicas={musicas.itens}>
        {musicas.escolho && (
          <Link href={`/cultos/${culto.ocorrencia_id}/musicas`} className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}>
            {musicas.itens.length ? "Editar músicas" : "Escolher músicas"}
          </Link>
        )}
      </SecaoMusicas>

      <section aria-labelledby="titulo-equipes" className="flex flex-col gap-3">
        <h2 id="titulo-equipes" className="font-titulo text-xl font-extrabold text-tinta">Equipes</h2>
        {equipes.length === 0 ? (
          <p className="text-base text-tinta-suave">Nenhuma equipe marcada para servir nos cultos ainda.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {equipes.map((e) => <Equipe key={e.ministerio_id} equipe={e} culto={culto.ocorrencia_id} organizo={organizo} />)}
          </ul>
        )}
      </section>

      {(observacoes || organizo) && (
        <section aria-labelledby="titulo-observacoes" className="flex flex-col gap-3">
          <h2 id="titulo-observacoes" className="font-titulo text-xl font-extrabold text-tinta">Observações para a equipe</h2>
          {observacoes && (
            <p className="whitespace-pre-wrap break-words" data-testid="observacoes-do-culto"><TextoCampo texto={observacoes} /></p>
          )}
          {organizo && <FormularioObservacoes culto={culto.ocorrencia_id} inicial={observacoes} />}
        </section>
      )}

      {o?.permite_reacoes && !o.cancelada && <BarraDeReacoes ocorrenciaId={o.ocorrencia_id} inicial={reacoes} />}
      {o?.pede_presenca && !o.cancelada && <PresencaDoEvento ocorrenciaId={o.ocorrencia_id} inicial={presencas} encerrada={o.data < hojeEmBrasilia()} />}

      <nav aria-label="Outros cultos" className="grid grid-cols-2 gap-3">
        {pagina.anterior ? <Link href={`/cultos/${pagina.anterior}`} className={classesBotao("secundario")}>Culto anterior</Link> : <span />}
        {pagina.proximo ? <Link href={`/cultos/${pagina.proximo}`} className={classesBotao("secundario")}>Próximo culto</Link> : <span />}
      </nav>
    </LeituraComLateral>
  );
}
