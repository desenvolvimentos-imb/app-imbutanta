import type { Metadata } from "next";
import { InformativoNaoEncontrado } from "@/components/InformativoNaoEncontrado";
import { LeituraInformativo } from "@/components/LeituraInformativo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerInformativo } from "@/lib/informativos/consultas";
import { validarId } from "@/lib/informativos/validacao";

export const metadata: Metadata = { title: "Informativo" };

// Leitura completa. Informativo que não existe e informativo que a pessoa não pode ler (outro ministério,
// rascunho, ex-participante...) dão a MESMA tela (RF-039): o banco devolve 0 linhas nos dois casos.
// Informativo arquivado continua legível: ele só sai da lista principal.
export default async function PaginaInformativo({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/informativos");
  const { id } = await params;
  const valido = validarId(id);
  const informativo = valido.ok ? await lerInformativo(valido.valor) : null;
  if (!informativo) return <InformativoNaoEncontrado />;

  return (
    <LeituraInformativo
      id={informativo.id}
      titulo={informativo.titulo}
      texto={informativo.texto}
      ministerioNome={informativo.ministerio_nome}
      fixado={informativo.fixado && informativo.situacao_efetiva === "publicado"}
      publicadoEm={informativo.publicado_em}
      editadoEm={informativo.editado_em}
      imagemAlt={informativo.imagem_alt}
      imagemVersao={informativo.imagem_versao}
    />
  );
}
