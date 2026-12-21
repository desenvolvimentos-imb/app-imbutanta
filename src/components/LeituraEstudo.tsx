// O estudo completo, como os leitores veem: selos, título, escopo, datas, capa, resumo e os blocos na ordem. É a
// MESMA tela para a leitura e para a prévia da gestão, para o autor ver exatamente o que será lido.
// Componente de servidor (o vídeo e a galeria de fotos são componentes de cliente dentro dele). O texto vem primeiro e
// as imagens carregam sob demanda.
// Leitura (021): rótulo, título e meta no alto; corpo de 17 px; as ações ("Marcar como concluído" e "Fazer quiz") na barra fixa do pé
// da tela (no celular a barra de navegação some enquanto ela existe). A prévia não passa `conclusao` nem `quiz`: sem barra.
import { TextoCampo } from "@/components/biblia/TextoCampo";
import Link from "next/link";
import { BlocoQuiz } from "@/components/BlocoQuiz";
import { BotaoConclusao } from "@/components/BotaoConclusao";
import { MarcaConcluido } from "@/components/MarcaConcluido";
import type { BlocoQuizDados } from "@/lib/quiz/consultas";
import { BlocoVideo } from "@/components/BlocoVideo";
import { GaleriaFotos, type FotoDaGaleria } from "@/components/GaleriaFotos";
import { classesBotao } from "@/components/estilos-botao";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { SelosEstudo } from "@/components/SelosEstudo";
import { TextoEstudo } from "@/components/TextoEstudo";
import { lerAnotacoes } from "@/lib/biblia/anotacoes";
import type {
  BlocoDoEstudo,
  EstudoLeitura,
  ImagemDoEstudo,
} from "@/lib/estudos/consultas";
import { formatarDataEstudo } from "@/lib/estudos/datas";

export function LeituraEstudo({
  estudo,
  blocos,
  imagens = [],
  quiz = null,
  conclusao,
}: {
  estudo: EstudoLeitura;
  blocos: BlocoDoEstudo[];
  imagens?: ImagemDoEstudo[];
  /** O bloco "Quiz" do fim. Só a leitura real passa isto; a prévia do estudo NÃO (parâmetro explícito). */
  quiz?: (BlocoQuizDados & { pessoaId: string }) | null;
  /** O botão "Marcar como concluído" (feature 017). Só a leitura real passa isto; a prévia NÃO (parâmetro explícito). `concluidoEm` nulo = não concluído. */
  conclusao?: { concluidoEm: string | null };
}) {
  // As fotos de cada bloco de fotos, na ordem, e a lista de TODAS as fotos do estudo (a ampliada passa por elas).
  const fotosDoBloco = new Map<string, FotoDaGaleria[]>();
  const todas: FotoDaGaleria[] = [];
  const inicioDoBloco = new Map<string, number>();
  for (const bloco of blocos) {
    if (bloco.tipo !== "fotos") continue;
    const doBloco = imagens
      .filter(
        (i) => i.papel === "foto" && i.bloco_id === bloco.id && i.descricao,
      )
      .sort((a, b) => a.posicao - b.posicao)
      .map((i): FotoDaGaleria => ({
        id: i.id,
        descricao: i.descricao ?? "",
        legenda: i.legenda,
      }));
    fotosDoBloco.set(bloco.id, doBloco);
    inicioDoBloco.set(bloco.id, todas.length);
    todas.push(...doBloco);
  }

  const quizNaTela = quiz && quiz.perguntas > 0 ? quiz : null;
  const textoQuiz = quizNaTela?.pontuacoes ? "Refazer quiz" : "Fazer quiz";
  const linkQuiz = (variante: "primario" | "secundario") =>
    quizNaTela && (
      <Link href={`/estudos/${estudo.id}/quiz`} className={classesBotao(variante, "formulario")}>
        {textoQuiz}
      </Link>
    );
  const podeConcluir = conclusao !== undefined && estudo.situacao === "publicado";

  return (
    <article>
      <LeituraComLateral>
        <header className="flex flex-col gap-2">
          <SelosEstudo ministerioNome={estudo.ministerio_nome} novo={estudo.novo} />
          <h1 className="break-words text-[28px] leading-tight text-tinta"><TextoCampo texto={estudo.titulo} /></h1>
          <p className="text-sm text-tinta-suave">
            {estudo.publicado_em ? `Publicado em ${formatarDataEstudo(estudo.publicado_em)}` : "Ainda não publicado"}
            {estudo.editado_em && <> · Editado em {formatarDataEstudo(estudo.editado_em)}</>}
          </p>
        </header>
        {estudo.capa_id && estudo.capa_alt && (
          // eslint-disable-next-line @next/next/no-img-element -- imagem protegida por sessão, servida pela rota autenticada
          <img
            src={`/estudos/${estudo.id}/imagem/${estudo.capa_id}?t=leitura`}
            alt={estudo.capa_alt}
            className="moldura-de-foto h-auto max-h-[28rem] w-full rounded-cartao border border-borda bg-superficie object-contain"
          />
        )}
        <p className="break-words font-medium text-tinta"><TextoCampo texto={estudo.resumo} /></p>
        {blocos.map((bloco) => {
          if (bloco.tipo === "texto") return <TextoEstudo key={bloco.id} texto={bloco.texto} anotacoes={lerAnotacoes(bloco.referencias)} />;
          if (bloco.tipo === "video") {
            const previa = imagens.find((i) => i.papel === "previa_video" && i.bloco_id === bloco.id);
            return (
              <BlocoVideo
                key={bloco.id}
                estudoId={estudo.id}
                blocoId={bloco.id}
                videoId={bloco.videoId}
                titulo={bloco.videoTitulo}
                previaId={previa?.id ?? null}
              />
            );
          }
          const fotos = fotosDoBloco.get(bloco.id) ?? [];
          if (fotos.length === 0) return null;
          return <GaleriaFotos key={bloco.id} estudoId={estudo.id} fotos={fotos} todas={todas} inicio={inicioDoBloco.get(bloco.id) ?? 0} />;
        })}
        {podeConcluir ? (
          <BotaoConclusao estudoId={estudo.id} concluidoEm={conclusao.concluidoEm} editadoEm={estudo.editado_em}>
            {linkQuiz("secundario")}
          </BotaoConclusao>
        ) : (
          quizNaTela && <BarraDeAcao>{linkQuiz("primario")}</BarraDeAcao>
        )}
        {conclusao && estudo.situacao !== "publicado" && conclusao.concluidoEm && (
          // Arquivado e já concluído: só mostra o estado (não conta mais no progresso, mas a pessoa vê o que marcou).
          <p className="flex flex-wrap items-center gap-2 text-base text-tinta">
            <MarcaConcluido data={formatarDataEstudo(conclusao.concluidoEm)} />
          </p>
        )}
        {quizNaTela && (
          <BlocoQuiz
            estudoId={estudo.id}
            quizId={quizNaTela.quizId}
            versao={quizNaTela.versao}
            pessoaId={quizNaTela.pessoaId}
            perguntas={quizNaTela.perguntas}
            pontuacoes={quizNaTela.pontuacoes}
          />
        )}
      </LeituraComLateral>
    </article>
  );
}
