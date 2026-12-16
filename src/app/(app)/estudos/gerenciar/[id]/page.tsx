import type { Metadata } from "next";
import { BotaoHistoricoDoItem } from "@/components/historico/BotaoHistoricoDoItem";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { FormularioEstudo } from "@/components/FormularioEstudo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";
import { AcoesEstudo } from "@/components/AcoesEstudo";
import { CartaoQuizGestao } from "@/components/CartaoQuizGestao";
import { ResumoQuiz } from "@/components/ResumoQuiz";
import { TotaisConclusao } from "@/components/TotaisConclusao";
import { lerTotaisConclusao } from "@/lib/progresso/consultas";
import { ALERTAS_ESTUDO } from "@/lib/estudos/alertas";
import { lerEstudoParaGestao, listarMinisteriosParaEstudo } from "@/lib/estudos/consultas";
import { estadoDeEstudo } from "@/lib/estudos/editor";
import { traduzirErroEstudo } from "@/lib/estudos/erros";
import { validarId } from "@/lib/estudos/validacao";
import { estadoDoQuizParaGestao, lerResumoQuiz } from "@/lib/quiz/consultas";

export const metadata: Metadata = { title: "Editar estudo" };

const SITUACOES = { rascunho: "Rascunho", publicado: "Publicado", arquivado: "Arquivado" } as const;

/** `?erro=` carrega só um CÓDIGO do banco; o texto vem sempre da tabela de mensagens (nada digitado na barra aparece). */
function mensagemDoErro(erro: string | undefined): string | undefined {
  if (!erro) return undefined;
  return `O estudo foi salvo, mas não foi publicado: ${traduzirErroEstudo({ message: erro })}`;
}

export default async function PaginaEditarEstudo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ alerta?: string; erro?: string }>;
}) {
  await exigirAcesso("/estudos/gerenciar");
  const { id } = await params;
  const { alerta, erro } = await searchParams;
  const valido = validarId(id);
  // Quem não gere o estudo recebe a MESMA tela de "não disponível" (o banco devolve nada nos dois casos).
  const dados = valido.ok ? await lerEstudoParaGestao(valido.valor) : null;
  if (!dados) return <EstudoIndisponivel />;
  const { estudo, blocos, imagens } = dados;
  const quiz = await estadoDoQuizParaGestao(estudo.id);
  const resumo = quiz ? await lerResumoQuiz(estudo.id) : null;
  // Totais de conclusão (feature 017): só para quem gerencia; sem nomes. Falha ou sem permissão: o cartão não aparece.
  const totais = await lerTotaisConclusao(estudo.id);
  const ministerioAtivo = estudo.ministerio_id === null || (await listarMinisteriosParaEstudo()).some((m) => m.id === estudo.ministerio_id);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Editar estudo</h1>
      <div><BotaoHistoricoDoItem tipo="estudo" id={id} /></div>
      <p className="text-base text-tinta-suave" data-testid="situacao-estudo">
        Situação: <strong>{SITUACOES[estudo.situacao]}</strong>
      </p>
      <MensagemInfo texto={ALERTAS_ESTUDO[alerta ?? ""]} />
      <MensagemErro texto={mensagemDoErro(erro)} />
      <FormularioEstudo
        key={estudo.id}
        modo="editar"
        id={estudo.id}
        escopoNome={estudo.ministerio_nome ?? "Da igreja (todos)"}
        situacao={estudo.situacao}
        inicial={estadoDeEstudo(estudo, blocos, imagens)}
      />
      {totais && <TotaisConclusao totais={totais} />}
      <CartaoQuizGestao estudoId={estudo.id} quiz={quiz}>
        {quiz && resumo && <ResumoQuiz resumo={resumo} />}
      </CartaoQuizGestao>
      <h2 className="text-[17px] text-tinta">Mais ações</h2>
      <AcoesEstudo
        id={estudo.id}
        titulo={estudo.titulo}
        situacao={estudo.situacao}
        ministerioAtivo={ministerioAtivo}
        semEditar
        semPublicar
      />
      <Link href="/estudos/gerenciar" className={`${classesBotao("link")} w-fit font-bold`}>
        Voltar à lista de estudos
      </Link>
    </section>
  );
}
