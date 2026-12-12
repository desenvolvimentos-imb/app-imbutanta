import type { Metadata } from "next";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { AcoesInformativo } from "@/components/AcoesInformativo";
import { AlertaLimiteFixados } from "@/components/AlertaLimiteFixados";
import { FormularioInformativo } from "@/components/FormularioInformativo";
import { InformativoNaoEncontrado } from "@/components/InformativoNaoEncontrado";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerParaGestao, listarFixados, ministeriosParaCriar } from "@/lib/informativos/consultas";
import { diaEmSaoPaulo } from "@/lib/informativos/datas";
import { traduzirErroInformativo } from "@/lib/informativos/erros";
import { validarId } from "@/lib/informativos/validacao";

export const metadata: Metadata = { title: "Editar informativo" };

const ALERTAS: Record<string, string> = {
  salvo: "Alterações salvas.",
  publicado: "Informativo publicado.",
};

const SITUACOES = { rascunho: "Rascunho", publicado: "Publicado", arquivado: "Arquivado" } as const;

/** `?erro=` carrega só um código do banco (ou `imagem:<codigo>`); o texto vem sempre da tabela de mensagens. */
function mensagemDoErro(erro: string | undefined): string | undefined {
  if (!erro) return undefined;
  if (erro.startsWith("imagem:")) {
    return `O informativo foi salvo, mas a imagem não: ${traduzirErroInformativo({ message: erro.slice(7) })}`;
  }
  return `As alterações foram salvas, mas o informativo não foi publicado: ${traduzirErroInformativo({ message: erro })}`;
}

export default async function PaginaEditarInformativo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ alerta?: string; erro?: string }>;
}) {
  const perfil = await exigirAcesso("/informativos/gerenciar");
  const { id } = await params;
  const { alerta, erro } = await searchParams;
  const valido = validarId(id);
  // Quem não gere o informativo recebe a MESMA tela de "não encontrado" (o banco devolve nulo nos dois casos).
  const informativo = valido.ok ? await lerParaGestao(valido.valor) : null;
  if (!informativo) return <InformativoNaoEncontrado />;
  const ministerioAtivo =
    informativo.ministerio_id === null || (await ministeriosParaCriar()).some((m) => m.id === informativo.ministerio_id);
  // Publicar parou no limite de 3 fixados: lista os 3 do escopo, com link para editar (RF-013).
  const fixadosDoEscopo =
    erro === "limite_fixados"
      ? await listarFixados(informativo.ministerio_id === null ? { tipo: "geral" } : { tipo: "ministerio", id: informativo.ministerio_id })
      : null;
  const validadeVencida = informativo.validade !== null && informativo.validade < diaEmSaoPaulo(new Date());

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Editar informativo</h1>
      <p className="text-base text-tinta-suave" data-testid="situacao-informativo">
        Situação: <strong>{SITUACOES[informativo.situacao_efetiva]}</strong>
      </p>
      <MensagemInfo texto={ALERTAS[alerta ?? ""]} />
      <MensagemErro texto={mensagemDoErro(erro)} />
      {fixadosDoEscopo && <AlertaLimiteFixados fixados={fixadosDoEscopo} />}
      {/* A chave muda a cada gravação: o formulário recomeça com os dados novos (e sem imagem pendente). */}
      <FormularioInformativo
        key={`${informativo.id}-${informativo.atualizado_em}-${informativo.imagem_versao ?? "sem"}`}
        modo="editar"
        informativo={informativo}
        administrador={perfil.papel === "administrador"}
      />
      <h2 className="text-[17px] text-tinta">Mais ações</h2>
      <AcoesInformativo
        id={informativo.id}
        titulo={informativo.titulo}
        situacao={informativo.situacao_efetiva}
        validadeVencida={validadeVencida}
        ministerioAtivo={ministerioAtivo}
        semEditar
        semPublicar={informativo.situacao_efetiva === "rascunho"}
      />
      <Link href="/informativos/gerenciar" className={`${classesBotao("link")} w-fit font-bold`}>
        Voltar à lista de gestão
      </Link>
      {informativo.situacao_efetiva === "publicado" && (
        <Link href={`/informativos/${informativo.id}`} className={`${classesBotao("link")} w-fit font-bold`}>
          Ver como os leitores veem
        </Link>
      )}
    </section>
  );
}
