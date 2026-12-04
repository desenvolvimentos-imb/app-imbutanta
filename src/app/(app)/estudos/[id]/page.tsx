import type { Metadata } from "next";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { LeituraEstudo } from "@/components/LeituraEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerEstudo, listarBlocos, listarImagens } from "@/lib/estudos/consultas";
import { validarId } from "@/lib/estudos/validacao";
import { lerBlocoQuiz } from "@/lib/quiz/consultas";

export const metadata: Metadata = { title: "Estudo" };

// Leitura completa. Estudo que não existe e estudo que a pessoa não pode ler (outro ministério, rascunho,
// ex-participante...) dão a MESMA tela (RF-008): o banco devolve 0 linhas nos dois casos. Estudo arquivado continua
// legível: ele só sai da lista principal.
export default async function PaginaEstudo({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirAcesso("/estudos");
  const { id } = await params;
  const valido = validarId(id);
  const estudo = valido.ok ? await lerEstudo(valido.valor) : null;
  if (!estudo) return <EstudoIndisponivel />;
  const [blocos, imagens, quiz] = await Promise.all([listarBlocos(estudo.id), listarImagens(estudo.id), lerBlocoQuiz(estudo.id)]);
  return <LeituraEstudo estudo={estudo} blocos={blocos} imagens={imagens} quiz={quiz ? { ...quiz, pessoaId: perfil.id } : null} />;
}
