"use client";
// As ações de estado do quiz na gestão: Voltar a rascunho (só com o quiz publicado) e Excluir quiz. As duas pedem confirmação
// com o texto exato do contrato (rotas.md). Em falha de rede, o quiz fica como estava e a mensagem explica o que fazer.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { excluirQuiz, mudarEstadoQuiz } from "@/app/(app)/estudos/gerenciar/[id]/quiz/acoes";

const BOTAO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";
const PERIGO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-red-800 px-4 text-base font-semibold text-white hover:bg-red-700 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60";

const MSG_SEM_CONEXAO = "Sem conexão. Verifique a internet e tente de novo. O quiz não foi alterado.";

export function AcoesQuiz({ estudoId, situacao }: { estudoId: string; situacao: "rascunho" | "publicado" }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState<"despublicar" | "excluir" | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function executar(acao: "despublicar" | "excluir") {
    setOcupado(true);
    setErro(null);
    try {
      const r = acao === "excluir" ? await excluirQuiz(estudoId) : await mudarEstadoQuiz(estudoId, "despublicar");
      if (!r.ok) {
        setErro(r.erro);
        setConfirmando(null);
        return;
      }
      if (acao === "excluir") router.replace(`/estudos/gerenciar/${estudoId}?aviso=quiz-excluido`);
      else {
        setConfirmando(null);
        router.refresh();
      }
    } catch {
      setErro(MSG_SEM_CONEXAO);
      setConfirmando(null);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section aria-labelledby="titulo-acoes-quiz" className="flex flex-col gap-3" data-testid="acoes-quiz">
      <h2 id="titulo-acoes-quiz" className="text-lg font-semibold text-slate-900">
        Mais ações do quiz
      </h2>
      {erro && (
        <p role="alert" className="rounded-lg border-2 border-red-800 bg-red-50 p-3 text-base text-red-950" data-testid="erro-acoes-quiz">
          {erro}
        </p>
      )}

      {situacao === "publicado" &&
        (confirmando === "despublicar" ? (
          <div role="alertdialog" aria-label="Voltar o quiz a rascunho?" className="flex flex-col gap-3 rounded-lg border-2 border-amber-800 bg-amber-50 p-3">
            <p className="text-base text-amber-950" data-testid="aviso-despublicar">
              As pontuações já guardadas continuam registradas, mas podem não corresponder às perguntas novas. Quem estiver respondendo agora terá o envio recusado e poderá recomeçar.
            </p>
            <button type="button" className={PERIGO} disabled={ocupado} onClick={() => executar("despublicar")}>
              Voltar a rascunho
            </button>
            <button type="button" className={BOTAO} disabled={ocupado} onClick={() => setConfirmando(null)}>
              Cancelar
            </button>
          </div>
        ) : (
          <button type="button" className={BOTAO} onClick={() => setConfirmando("despublicar")}>
            Voltar a rascunho
          </button>
        ))}

      {confirmando === "excluir" ? (
        <div role="alertdialog" aria-label="Excluir o quiz?" className="flex flex-col gap-3 rounded-lg border-2 border-red-800 bg-red-50 p-3">
          <p className="text-base text-red-950" data-testid="aviso-excluir">
            Excluir o quiz apaga também os resultados de todas as pessoas. Isso não pode ser desfeito.
          </p>
          <button type="button" className={PERIGO} disabled={ocupado} onClick={() => executar("excluir")}>
            Excluir quiz
          </button>
          <button type="button" className={BOTAO} disabled={ocupado} onClick={() => setConfirmando(null)}>
            Cancelar
          </button>
        </div>
      ) : (
        <button type="button" className={BOTAO} onClick={() => setConfirmando("excluir")}>
          Excluir quiz
        </button>
      )}
    </section>
  );
}
