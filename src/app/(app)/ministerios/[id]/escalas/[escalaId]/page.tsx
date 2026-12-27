import type { Metadata } from "next";
import { BotaoHistoricoDoItem } from "@/components/historico/BotaoHistoricoDoItem";
import Link from "next/link";
import { notFound } from "next/navigation";
import { classesCartao } from "@/components/base/Cartao";
import { MensagemAtencao, MensagemInfo } from "@/components/MensagemErro";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { BotoesResposta } from "@/components/BotoesResposta";
import { SeloResposta } from "@/components/SeloResposta";
import { SeloSituacao } from "@/components/CartaoEscala";
import { EditorVagas } from "@/components/EditorVagas";
import { FormularioEscala } from "@/components/FormularioEscala";
import { FormularioPedidoTroca } from "@/components/FormularioPedidoTroca";
import { ListaVagas } from "@/components/ListaVagas";
import { SeloTroca } from "@/components/SeloTroca";
import { PublicarEscala } from "@/components/PublicarEscala";
import { cultosDasEscalas, cultosParaEscala } from "@/lib/cultos/consultas";
import { exigirAcesso } from "@/lib/auth/sessao";
import { disponibilidadeDaEscala } from "@/lib/disponibilidade/consultas";
import {
  lerEscala, listarCandidatasTroca, listarCandidatos, listarFuncoes, listarPedidosDaEscala,
} from "@/lib/escalas/consultas";
import { formatarDataHora } from "@/lib/escalas/datas";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { lerDadosLouvor, ministerioTemGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import { cancelarEscala, editarEscala } from "../acoes";

export const metadata: Metadata = { title: "Escala" };

// Em Next.js 16, `params` é uma Promise e precisa de await.
export default async function PaginaEscala({ params }: { params: Promise<{ id: string; escalaId: string }> }) {
  const { id, escalaId } = await params;
  await exigirAcesso(`/ministerios/${id}/escalas/${escalaId}`);

  // O banco só entrega a escala a quem pode vê-la; para os demais é "não encontrado".
  const detalhe = await lerEscala(escalaId);
  if (!detalhe || detalhe.escala.ministerio_id !== id) notFound();

  const { escala } = detalhe;
  const gestor = detalhe.papel === "gestor";
  const editavel = gestor && escala.ministerio_ativo && escala.situacao !== "cancelada" && !detalhe.somente_leitura;

  const minhasVagas = detalhe.vagas.filter((v) => v.minha);
  const [pedidos, candidatasTroca] = await Promise.all([
    listarPedidosDaEscala(escalaId),
    detalhe.pode_pedir_troca && minhasVagas.length > 0 ? listarCandidatasTroca(minhasVagas[0].id) : Promise.resolve([]),
  ]);

  // Só o gestor vê a disponibilidade das pessoas na data da escala (004, RF-028 a RF-030). Fica vazio
  // quando a data não pertence a nenhuma consulta do ministério: então nada é mostrado.
  const disponibilidade = gestor ? Object.fromEntries(await disponibilidadeDaEscala(escalaId)) : {};

  // Louvor (005): pessoas desta escala cuja ultrapassagem de limite o líder aceitou e que continua valendo.
  let excecoesDoLider: string[] = [];
  if (gestor && (await ministerioTemGeracao(id))) {
    try {
      const retrato = await lerDadosLouvor(id, primeiroDiaDoMes(escala.data));
      if (retrato) {
        excecoesDoLider = montarConferencia(retrato.dados).violacoes
          .filter((v) => v.excecaoDoLider && v.violacao.dados.escalaId === escalaId && v.violacao.pessoaId)
          .map((v) => v.violacao.pessoaId!);
      }
    } catch {
      excecoesDoLider = []; // sem o retrato do Louvor a tela de escala segue como na 003
    }
  }

  const [funcoes, candidatos] = editavel
    ? await Promise.all([listarFuncoes(id, true), listarCandidatos(escalaId)])
    : [[], []];

  // Culto da escala (031). Ao editar, a lista inclui o culto atual mesmo que ele já não possa ser escolhido (cancelado, por exemplo).
  const culto = (await cultosDasEscalas([escalaId])).get(escalaId);
  let cultos = editavel ? (await cultosParaEscala()).filter((c) => c.hora_inicio !== null) : [];
  if (editavel && culto && !cultos.some((c) => c.ocorrencia_id === culto.ocorrencia_id)) {
    cultos = [{ ocorrencia_id: culto.ocorrencia_id, titulo: culto.titulo, data: escala.data, hora_inicio: escala.horario }, ...cultos];
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight">{escala.evento}</h1>
        <p className="flex flex-wrap items-center gap-2">
          <SeloSituacao situacao={escala.situacao} />
          <span className="text-base text-tinta-suave">{escala.ministerio}</span>
        </p>
        <p className="text-lg font-semibold text-tinta">{formatarDataHora(escala.data, escala.horario)}</p>
      </div>
      {escala.observacao && <p className="text-base">{escala.observacao}</p>}
      {culto?.cancelado && <MensagemAtencao texto="Culto cancelado." />}
      {culto?.pode_ver && (
        <p>
          <Link href={`/cultos/${culto.ocorrencia_id}`} className="font-bold text-marca underline">Ver página do culto</Link>
        </p>
      )}

      {escala.situacao === "cancelada" && <MensagemAtencao texto="Esta escala foi cancelada." />}
      {escala.situacao !== "cancelada" && detalhe.somente_leitura && <MensagemInfo texto="Escala encerrada: não pode mais ser alterada." />}
      {escala.situacao === "rascunho" && gestor && (
        <MensagemInfo texto="Rascunho: só você e os administradores veem esta escala. Publique quando estiver pronta." />
      )}

      {editavel && (
        <section aria-labelledby="titulo-dados" className={`${classesCartao("padrao")} flex flex-col gap-4`}>
          <h2 id="titulo-dados" className="font-titulo text-xl font-extrabold text-tinta">Dados da escala</h2>
          <FormularioEscala
            acao={editarEscala}
            ministerioId={id}
            escalaId={escala.id}
            cultos={cultos}
            cultoAtual={culto?.ocorrencia_id ?? ""}
            key={culto?.ocorrencia_id ?? "sem-culto"}
            inicial={{ evento: escala.evento, data: escala.data, horario: escala.horario, observacao: escala.observacao }}
            rotuloBotao="Salvar alterações"
            alertaRespostas={escala.situacao === "publicada"}
          />
        </section>
      )}

      {detalhe.minha_resposta && escala.situacao !== "cancelada" && (
        <section aria-labelledby="titulo-minha-resposta" className={`${classesCartao("padrao")} flex flex-col gap-3 border-marca!`}>
          <h2 id="titulo-minha-resposta" className="font-titulo text-xl font-extrabold text-tinta">Sua participação</h2>
          <div><SeloResposta resposta={detalhe.minha_resposta.resposta} /></div>
          {detalhe.minha_resposta.resposta === "recusado" && detalhe.minha_resposta.motivo && (
            <p className="text-base text-tinta-suave">Motivo: {detalhe.minha_resposta.motivo}</p>
          )}
          {detalhe.pode_responder ? (
            <BotoesResposta escalaId={escala.id} ministerioId={id} evento={escala.evento} atual={detalhe.minha_resposta.resposta} />
          ) : (
            detalhe.iniciada && <p className="text-base text-tinta-suave">O horário de início já passou: a resposta não pode mais ser mudada.</p>
          )}
        </section>
      )}

      {detalhe.pode_pedir_troca && minhasVagas.length > 0 && (
        <section aria-labelledby="titulo-troca" className="flex flex-col gap-3">
          <h2 id="titulo-troca" className="font-titulo text-xl font-extrabold text-tinta">Não vai poder ir?</h2>
          <p className="text-base text-tinta-suave">
            Peça que outra pessoa do ministério assuma a vaga. A pessoa aceita e o líder aprova; até lá, nada muda na escala.
          </p>
          <ul className="flex flex-col gap-3">
            {minhasVagas.map((v) => {
              const nomeVaga = `${v.funcao}${v.rotulo ? ` · ${v.rotulo}` : ""}`;
              const pedido = pedidos.find((p) => p.vaga_id === v.id && p.solicitante_id === v.pessoa?.id);
              return (
                <li key={v.id} className={`${classesCartao("padrao")} flex flex-col gap-2`}>
                  <p className="text-base font-extrabold">{nomeVaga}</p>
                  {pedido ? (
                    <>
                      <p className="text-base">Pedido para {pedido.indicada}.</p>
                      <div><SeloTroca situacao={pedido.situacao} /></div>
                      <p className="text-sm text-tinta-suave">Acompanhe e cancele em &quot;Pedidos de troca&quot;.</p>
                    </>
                  ) : (
                    <FormularioPedidoTroca vagaId={v.id} escalaId={escala.id} ministerioId={id} nomeVaga={nomeVaga} candidatas={candidatasTroca} />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="titulo-vagas" className="flex flex-col gap-4">
        <h2 id="titulo-vagas" className="font-titulo text-xl font-extrabold text-tinta">Vagas</h2>
        {editavel ? (
          <EditorVagas ministerioId={id} escalaId={escala.id} vagas={detalhe.vagas} funcoes={funcoes} candidatos={candidatos} disponibilidade={disponibilidade} excecoesDoLider={excecoesDoLider} />
        ) : (
          <ListaVagas vagas={detalhe.vagas} disponibilidade={disponibilidade} excecoesDoLider={excecoesDoLider} />
        )}
      </section>

      {editavel && (
        <section aria-labelledby="titulo-situacao" className="flex flex-col gap-4">
          <h2 id="titulo-situacao" className="font-titulo text-xl font-extrabold text-tinta">Publicação</h2>
          {escala.situacao === "rascunho" && <PublicarEscala ministerioId={id} escalaId={escala.id} vagasEmAberto={detalhe.vagas.filter((v) => v.em_aberto).length} />}
          <AcaoComConfirmacao
            rotulo="Cancelar escala"
            rotuloConfirmar="Confirmar cancelamento"
            alerta="A escala não é apagada: continua visível para quem estava escalado, marcada como cancelada. Pedidos de troca em andamento perdem efeito."
            acao={cancelarEscala}
            campos={{ ministerio: id, escala: escala.id }}
          />
        </section>
      )}
      {/* Só quem gere a escala tem acesso ao histórico: para os demais o link daria "página não encontrada". */}
      {gestor && <BotaoHistoricoDoItem tipo="escala" id={escalaId} />}
    </>
  );
}
