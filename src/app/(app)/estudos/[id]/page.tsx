import type { Metadata } from "next";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { AlertaTrilhas } from "@/components/AlertaTrilhas";
import { MarcarAberto } from "@/components/SeloNovo";
import { LeituraEstudo } from "@/components/LeituraEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerEstudo, listarBlocos, listarImagens } from "@/lib/estudos/consultas";
import { validarId } from "@/lib/estudos/validacao";
import { lerConclusao } from "@/lib/progresso/consultas";
import { lerBlocoQuiz } from "@/lib/quiz/consultas";
import { lerTrilhasDoEstudo } from "@/lib/trilhas/consultas";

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
  const [blocos, imagens, quiz, concluidoEm, trilhas] = await Promise.all([
    listarBlocos(estudo.id),
    listarImagens(estudo.id),
    lerBlocoQuiz(estudo.id),
    // Falha ao ler a conclusão não derruba o estudo: o botão aparece como "Marcar" e a pessoa pode tentar de novo.
    lerConclusao(estudo.id).catch(() => null),
    // Trilhas (019): o aviso "Faz parte da trilha X". Falha vira lista vazia: o estudo nunca deixa de abrir por causa dele.
    lerTrilhasDoEstudo(estudo.id),
  ]);
  return (
    <>
      <AlertaTrilhas trilhas={trilhas} />
      <MarcarAberto id={estudo.id} />
      <LeituraEstudo
        estudo={estudo}
        blocos={blocos}
        imagens={imagens}
        quiz={quiz ? { ...quiz, pessoaId: perfil.id } : null}
        conclusao={{ concluidoEm }}
      />
    </>
  );
}
