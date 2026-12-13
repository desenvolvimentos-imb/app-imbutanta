"use client";
// Ações de uma trilha NA GESTÃO, conforme o estado (feature 019, RF-009, RF-022):
//   rascunho:  excluir (publicar fica no formulário: "Salvar e publicar")
//   publicado: arquivar, excluir, e "Comece por aqui" (só o administrador, só trilha da igreja)
//   arquivado: reativar, excluir
// Excluir pede confirmação e diz que estudos e conclusões ficam. Cada ação trata a falha de rede: mensagem em português e o estado não muda.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemErro } from "@/components/MensagemErro";
import { excluirTrilha, marcarComecePorAqui, mudarEstadoTrilha, type AcaoDeEstadoTrilha } from "@/app/(app)/estudos/trilhas/acoes";

type Props = {
  id: string;
  nome: string;
  versao: number;
  situacao: "rascunho" | "publicado" | "arquivado";
  comecePorAqui: boolean;
  /** Administrador e trilha da igreja: pode marcar "Comece por aqui". */
  podeMarcar: boolean;
};

const MSG_SEM_CONEXAO = "Sem conexão. Verifique a internet e tente de novo. A trilha não foi alterada.";
const ALERTA = { arquivar: "arquivada", reativar: "reativada" } as const;

export function AcoesTrilha({ id, nome, versao, situacao, comecePorAqui, podeMarcar }: Props) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [confirmando, setConfirmando] = useState(false);

  async function rodar(fazer: () => Promise<{ ok: boolean; erro?: string }>, aposSucesso: () => void) {
    setOcupado(true);
    setErro(undefined);
    try {
      const r = await fazer();
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      aposSucesso();
    } catch {
      setErro(MSG_SEM_CONEXAO);
    } finally {
      setOcupado(false);
    }
  }

  const mudar = (acao: AcaoDeEstadoTrilha) =>
    rodar(
      () => mudarEstadoTrilha(id, versao, acao),
      () => {
        router.replace(`/estudos/trilhas/gerenciar/${id}?alerta=${ALERTA[acao as "arquivar" | "reativar"]}`);
        router.refresh();
      },
    );

  return (
    <div className="flex flex-col gap-3" data-testid="acoes-trilha">
      <MensagemErro texto={erro} />
      <div className="flex flex-col gap-2">
        {situacao === "publicado" && (
          <button type="button" className={classesBotao("secundario")} disabled={ocupado} aria-label={`Arquivar: ${nome}`} onClick={() => void mudar("arquivar")}>
            Arquivar
          </button>
        )}
        {situacao === "arquivado" && (
          <button type="button" className={classesBotao("primario")} disabled={ocupado} aria-label={`Reativar: ${nome}`} onClick={() => void mudar("reativar")}>
            Reativar
          </button>
        )}
        {situacao === "publicado" && podeMarcar && (
          <button
            type="button"
            className={classesBotao("secundario")}
            disabled={ocupado}
            aria-pressed={comecePorAqui}
            onClick={() =>
              void rodar(
                () => marcarComecePorAqui(id, !comecePorAqui),
                () => {
                  router.replace(`/estudos/trilhas/gerenciar/${id}?alerta=${comecePorAqui ? "sem-marca" : "marcada"}`);
                  router.refresh();
                },
              )
            }
          >
            {comecePorAqui ? "Tirar de “Comece por aqui”" : "Marcar como “Comece por aqui”"}
          </button>
        )}
        {!confirmando && (
          <button type="button" className={classesBotao("secundario")} disabled={ocupado} aria-label={`Excluir: ${nome}`} onClick={() => setConfirmando(true)}>
            Excluir
          </button>
        )}
      </div>
      {confirmando && (
        <div role="group" aria-label={`Confirmar exclusão de ${nome}`} className="flex flex-col gap-3 rounded-cartao border-2 border-erro bg-erro-fundo p-4">
          <p className="text-base text-erro-texto">Excluir a trilha é definitivo. Os estudos e as conclusões de quem os estudou continuam como estão.</p>
          {situacao === "publicado" && (
            <>
              <p className="text-base text-erro-texto">Se você só quer tirar a trilha da lista, arquive: dá para reativar depois.</p>
              <button type="button" className={classesBotao("secundario")} disabled={ocupado} onClick={() => void mudar("arquivar")}>
                Arquivar em vez de excluir
              </button>
            </>
          )}
          <button
            type="button"
            className={classesBotao("perigo")}
            disabled={ocupado}
            onClick={() =>
              void rodar(
                () => excluirTrilha(id),
                () => router.replace("/estudos/trilhas/gerenciar?alerta=excluida"),
              )
            }
          >
            Confirmar exclusão definitiva
          </button>
          <button type="button" className={classesBotao("secundario")} disabled={ocupado} onClick={() => setConfirmando(false)}>
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}
