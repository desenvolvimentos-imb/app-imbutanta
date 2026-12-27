import type { Metadata } from "next";
import { AvisoNaoEncontrado } from "@/components/AvisoNaoEncontrado";
import { LeituraAviso } from "@/components/LeituraAviso";
import { MarcarAberto } from "@/components/SeloNovo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerAviso } from "@/lib/avisos/consultas";
import { validarId } from "@/lib/avisos/validacao";
import { lerAnotacoes } from "@/lib/biblia/anotacoes";

export const metadata: Metadata = { title: "Aviso" };

// Leitura completa. Aviso que não existe e aviso que a pessoa não pode ler (outro ministério,
// rascunho, ex-participante...) dão a MESMA tela (RF-039): o banco devolve 0 linhas nos dois casos.
// Aviso arquivado continua legível: ele só sai da lista principal.
export default async function PaginaAviso({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/avisos");
  const { id } = await params;
  const valido = validarId(id);
  const aviso = valido.ok ? await lerAviso(valido.valor) : null;
  if (!aviso) return <AvisoNaoEncontrado />;

  return (
    <>
    <MarcarAberto id={aviso.id} />
    <LeituraAviso
      id={aviso.id}
      titulo={aviso.titulo}
      texto={aviso.texto}
      ministerioNome={aviso.ministerio_nome}
      fixado={aviso.fixado && aviso.situacao_efetiva === "publicado"}
      publicadoEm={aviso.publicado_em}
      editadoEm={aviso.editado_em}
      imagemAlt={aviso.imagem_alt}
      imagemVersao={aviso.imagem_versao}
      anotacoes={lerAnotacoes(aviso.referencias_biblicas)}
    />
    </>
  );
}
