import type { Metadata } from "next";
import { BotaoHistoricoDoItem } from "@/components/historico/BotaoHistoricoDoItem";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { AcoesAviso } from "@/components/AcoesAviso";
import { AlertaLimiteFixados } from "@/components/AlertaLimiteFixados";
import { FormularioAviso } from "@/components/FormularioAviso";
import { AvisoNaoEncontrado } from "@/components/AvisoNaoEncontrado";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerParaGestao, listarFixados, ministeriosParaCriar } from "@/lib/avisos/consultas";
import { diaEmSaoPaulo } from "@/lib/avisos/datas";
import { traduzirErroAviso } from "@/lib/avisos/erros";
import { validarId } from "@/lib/avisos/validacao";

export const metadata: Metadata = { title: "Editar aviso" };

const ALERTAS: Record<string, string> = {
  salvo: "Alterações salvas.",
  publicado: "Aviso publicado.",
};

const SITUACOES = { rascunho: "Rascunho", publicado: "Publicado", arquivado: "Arquivado" } as const;

/** `?erro=` carrega só um código do banco (ou `imagem:<codigo>`); o texto vem sempre da tabela de mensagens. */
function mensagemDoErro(erro: string | undefined): string | undefined {
  if (!erro) return undefined;
  if (erro.startsWith("imagem:")) {
    return `O aviso foi salvo, mas a imagem não: ${traduzirErroAviso({ message: erro.slice(7) })}`;
  }
  return `As alterações foram salvas, mas o aviso não foi publicado: ${traduzirErroAviso({ message: erro })}`;
}

export default async function PaginaEditarAviso({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ alerta?: string; erro?: string }>;
}) {
  const perfil = await exigirAcesso("/avisos/gerenciar");
  const { id } = await params;
  const { alerta, erro } = await searchParams;
  const valido = validarId(id);
  // Quem não gere o aviso recebe a MESMA tela de "não encontrado" (o banco devolve nulo nos dois casos).
  const aviso = valido.ok ? await lerParaGestao(valido.valor) : null;
  if (!aviso) return <AvisoNaoEncontrado />;
  const ministerioAtivo =
    aviso.ministerio_id === null || (await ministeriosParaCriar()).some((m) => m.id === aviso.ministerio_id);
  // Publicar parou no limite de 3 fixados: lista os 3 do escopo, com link para editar (RF-013).
  const fixadosDoEscopo =
    erro === "limite_fixados"
      ? await listarFixados(aviso.ministerio_id === null ? { tipo: "geral" } : { tipo: "ministerio", id: aviso.ministerio_id })
      : null;
  const validadeVencida = aviso.validade !== null && aviso.validade < diaEmSaoPaulo(new Date());

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Editar aviso</h1>
      <div><BotaoHistoricoDoItem tipo="aviso" id={id} /></div>
      <p className="text-base text-tinta-suave" data-testid="situacao-aviso">
        Situação: <strong>{SITUACOES[aviso.situacao_efetiva]}</strong>
      </p>
      <MensagemInfo texto={ALERTAS[alerta ?? ""]} />
      <MensagemErro texto={mensagemDoErro(erro)} />
      {fixadosDoEscopo && <AlertaLimiteFixados fixados={fixadosDoEscopo} />}
      {/* A chave muda a cada gravação: o formulário recomeça com os dados novos (e sem imagem pendente). */}
      <FormularioAviso
        key={`${aviso.id}-${aviso.atualizado_em}-${aviso.imagem_versao ?? "sem"}`}
        modo="editar"
        aviso={aviso}
        administrador={perfil.papel === "administrador"}
      />
      <h2 className="text-[17px] text-tinta">Mais ações</h2>
      <AcoesAviso
        id={aviso.id}
        titulo={aviso.titulo}
        situacao={aviso.situacao_efetiva}
        validadeVencida={validadeVencida}
        ministerioAtivo={ministerioAtivo}
        semEditar
        semPublicar={aviso.situacao_efetiva === "rascunho"}
      />
      <Link href="/avisos/gerenciar" className={`${classesBotao("link")} w-fit font-bold`}>
        Voltar à lista de gestão
      </Link>
      {aviso.situacao_efetiva === "publicado" && (
        <Link href={`/avisos/${aviso.id}`} className={`${classesBotao("link")} w-fit font-bold`}>
          Ver como os leitores veem
        </Link>
      )}
    </section>
  );
}
