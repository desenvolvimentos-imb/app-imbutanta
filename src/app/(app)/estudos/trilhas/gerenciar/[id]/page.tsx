import type { Metadata } from "next";
import Link from "next/link";
import { AcoesTrilha } from "@/components/AcoesTrilha";
import { FormularioTrilha } from "@/components/FormularioTrilha";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { TotaisTrilha } from "@/components/TotaisTrilha";
import { TrilhaIndisponivel } from "@/components/TrilhaIndisponivel";
import { exigirAcesso } from "@/lib/auth/sessao";
import { mensagemDeErroTrilha } from "@/lib/trilhas/erros";
import { lerTotaisTrilha, lerTrilha, listarEscoposParaTrilha, listarEstudosParaTrilha, listarPassosDaGestao } from "@/lib/trilhas/consultas";
import { validarId } from "@/lib/trilhas/validacao";

export const metadata: Metadata = { title: "Editar trilha" };

const SITUACOES = { rascunho: "Rascunho", publicado: "Publicado", arquivado: "Arquivado" } as const;
const AVISOS: Record<string, string> = {
  salva: "Pronto: a trilha foi salva.",
  publicada: "Pronto: a trilha foi publicada.",
  arquivada: "Pronto: a trilha foi arquivada. Ela some das listas, mas dá para reativar.",
  reativada: "Pronto: a trilha foi reativada.",
  marcada: "Pronto: esta é a trilha “Comece por aqui” na tela inicial.",
  "sem-marca": "Pronto: a trilha deixou de ser a “Comece por aqui”.",
};

// Editar uma trilha (feature 019). Quem não gerencia o escopo (ou a trilha não existe) recebe a MESMA tela de "não disponível".
export default async function PaginaEditarTrilha({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string; erro?: string }> }) {
  const perfil = await exigirAcesso("/estudos/trilhas/gerenciar");
  const { id } = await params;
  const { aviso, erro } = await searchParams;
  const valido = validarId(id);
  const trilha = valido.ok ? await lerTrilha(valido.valor) : null;
  if (!trilha || !trilha.gerenciavel) return <TrilhaIndisponivel />;

  const [passos, estudos, escopos, totais] = await Promise.all([
    listarPassosDaGestao(trilha.id),
    listarEstudosParaTrilha(trilha.ministerio_id),
    listarEscoposParaTrilha(),
    // Só para quem gerencia e só para trilha publicada; sem nomes. Falha ou sem permissão: o cartão não aparece.
    trilha.situacao === "publicado" ? lerTotaisTrilha(trilha.id) : Promise.resolve(null),
  ]);
  const escopoNome = trilha.ministerio_id === null ? "Da igreja (todos)" : (escopos.find((m) => m.id === trilha.ministerio_id)?.nome ?? "Ministério");
  const ministerioAtivo = trilha.ministerio_id === null || escopos.some((m) => m.id === trilha.ministerio_id);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Editar trilha</h1>
      <p className="text-base text-slate-800" data-testid="situacao-trilha">
        Situação: <strong>{SITUACOES[trilha.situacao]}</strong>
        {trilha.comece_por_aqui ? " · ★ Comece por aqui" : ""}
      </p>
      <MensagemInfo texto={AVISOS[aviso ?? ""]} />
      <MensagemInfo texto={aviso === "salva-sem-publicar" ? "A trilha foi salva, mas não foi publicada." : undefined} />
      <MensagemErro texto={erro ? mensagemDeErroTrilha({ message: erro }) : undefined} />
      <div className="max-w-prose">
        <Link href={`/estudos/trilhas/gerenciar/${trilha.id}/previa`} className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-slate-500 bg-white px-4 text-base font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
          Ver a prévia (como o leitor vê)
        </Link>
      </div>
      <FormularioTrilha
        key={`${trilha.id}:${trilha.versao}`}
        modo="editar"
        id={trilha.id}
        versao={trilha.versao}
        escopo={trilha.ministerio_id ?? "geral"}
        escopoNome={escopoNome}
        situacao={trilha.situacao}
        inicial={{
          nome: trilha.nome,
          descricao: trilha.descricao,
          passos: passos.map((p) => ({ estudoId: p.estudo_id, observacao: p.observacao ?? "", titulo: p.titulo, situacao_estudo: p.situacao_estudo })),
        }}
        estudos={estudos}
      />
      {totais && <TotaisTrilha totais={totais} />}
      <h2 className="text-lg font-semibold text-slate-900">Mais ações</h2>
      {!ministerioAtivo && trilha.situacao !== "publicado" && <p className="text-sm text-slate-800">O ministério desta trilha está desativado: não é possível publicá-la nem reativá-la.</p>}
      <AcoesTrilha
        id={trilha.id}
        nome={trilha.nome}
        versao={trilha.versao}
        situacao={trilha.situacao}
        comecePorAqui={trilha.comece_por_aqui}
        podeMarcar={perfil.papel === "administrador" && trilha.ministerio_id === null}
      />
      <Link href="/estudos/trilhas/gerenciar" className="text-lg font-semibold text-blue-900 underline">
        Voltar à gestão de trilhas
      </Link>
    </section>
  );
}
