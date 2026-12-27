"use client";
// Ações de um estudo NA GESTÃO, conforme o estado (a lógica dos avisos):
//   rascunho:  editar, publicar, excluir
//   publicado: editar, voltar a rascunho, arquivar, excluir
//   arquivado: editar, desarquivar, excluir
// Excluir é definitivo e pede confirmação (em publicado, sugere arquivar). Em ministério desativado, Publicar e Desarquivar
// somem e a tela explica por quê. Cada ação trata a falha de rede: mensagem em português e o estado do estudo não muda.
// Depois de dar certo, a página recarrega com `?alerta=` (a lista continua nos mesmos filtros).
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemErro } from "@/components/MensagemErro";
import type { ResultadoAcao } from "@/lib/estudos/resultado-acao";
import { excluirEstudo, mudarEstado, type AcaoDeEstado } from "@/app/(app)/estudos/gerenciar/acoes";

type Props = {
  id: string;
  titulo: string;
  situacao: "rascunho" | "publicado" | "arquivado";
  ministerioAtivo: boolean;
  /** Na página de edição o botão "Editar" não se repete. */
  semEditar?: boolean;
  /** Na página de edição o rascunho já tem o "Salvar e publicar" do formulário. */
  semPublicar?: boolean;
  /** Numa lista com vários itens, "Publicar" não é o botão cheio: o da tela é "Novo estudo". */
  naLista?: boolean;
};

const MSG_SEM_CONEXAO = "Sem conexão. Verifique a internet e tente de novo. O estudo não foi alterado.";
const ALERTA_DA_ACAO: Record<AcaoDeEstado | "excluir", string> = {
  publicar: "publicado",
  despublicar: "despublicado",
  arquivar: "arquivado",
  desarquivar: "desarquivado",
  excluir: "excluido",
};

export function AcoesEstudo({ id, titulo, situacao, ministerioAtivo, semEditar = false, semPublicar = false, naLista = false }: Props) {
  const router = useRouter();
  const caminho = usePathname();
  const parametros = useSearchParams();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | undefined>();
  const [confirmando, setConfirmando] = useState(false);

  async function executar(acao: AcaoDeEstado | "excluir") {
    setOcupado(true);
    setErro(undefined);
    try {
      const r: ResultadoAcao = acao === "excluir" ? await excluirEstudo(id) : await mudarEstado(id, acao);
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      // Excluído, a edição não existe mais: volta à lista. Nos outros casos recarrega a mesma tela com o aviso.
      if (acao === "excluir" && caminho !== "/estudos/gerenciar") {
        router.replace(`/estudos/gerenciar?alerta=${ALERTA_DA_ACAO.excluir}`);
        return;
      }
      const novos = new URLSearchParams(parametros.toString());
      novos.set("alerta", ALERTA_DA_ACAO[acao]);
      router.replace(`${caminho}?${novos.toString()}`);
      router.refresh();
    } catch {
      setErro(MSG_SEM_CONEXAO);
    } finally {
      setOcupado(false);
    }
  }

  const acaoDeEstado = (rotulo: string, acao: AcaoDeEstado, classes: string) => (
    <button type="button" className={classes} disabled={ocupado} aria-label={`${rotulo}: ${titulo}`} onClick={() => executar(acao)}>
      {rotulo}
    </button>
  );
  const botao = (rotulo: string, acao: AcaoDeEstado) => acaoDeEstado(rotulo, acao, classesBotao(naLista ? "secundario" : "primario"));
  const link = (rotulo: string, acao: AcaoDeEstado) => acaoDeEstado(rotulo, acao, `${classesBotao("link")} font-bold`);

  return (
    <div className="flex flex-col gap-3" data-testid="acoes-estudo">
      <MensagemErro texto={erro} />
      {(!semEditar || (situacao === "rascunho" && !semPublicar && ministerioAtivo) || (situacao === "arquivado" && ministerioAtivo)) && (
        <div className="flex gap-3 [&>*]:flex-1">
          {!semEditar && (
            <Link href={`/estudos/gerenciar/${id}`} className={classesBotao("secundario")} aria-label={`Editar: ${titulo}`}>
              Editar
            </Link>
          )}
          {situacao === "rascunho" && !semPublicar && ministerioAtivo && botao("Publicar", "publicar")}
          {situacao === "arquivado" && ministerioAtivo && botao("Desarquivar", "desarquivar")}
        </div>
      )}
      {!ministerioAtivo && situacao !== "publicado" && (
        <p className="text-base text-tinta-suave">
          O ministério deste estudo está desativado: não é possível {situacao === "arquivado" ? "desarquivá-lo" : "publicá-lo"}.
        </p>
      )}
      {/* O que se usa pouco fica em uma fileira de links. */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 empty:hidden">
        {situacao === "publicado" && link("Voltar a rascunho", "despublicar")}
        {situacao === "publicado" && link("Arquivar", "arquivar")}
        {!confirmando && (
          <button type="button" className={`${classesBotao("link")} font-bold text-erro! hover:bg-erro-fundo!`} disabled={ocupado} aria-label={`Excluir: ${titulo}`} onClick={() => setConfirmando(true)}>
            Excluir
          </button>
        )}
      </div>
      {confirmando && (
        <div role="group" aria-label={`Confirmar exclusão de ${titulo}`} className="flex flex-col gap-3 rounded-cartao border-2 border-erro bg-erro-fundo p-4">
          <p className="text-base text-erro-texto">Excluir é definitivo e apaga também as fotos e a capa. Não dá para desfazer.</p>
          {situacao === "publicado" && (
            <>
              <p className="text-base text-erro-texto">Se você só quer tirar o estudo da lista, arquive: ele continua consultável.</p>
              <button type="button" className={classesBotao("secundario")} disabled={ocupado} onClick={() => executar("arquivar")}>
                Arquivar em vez de excluir
              </button>
            </>
          )}
          <button type="button" className={classesBotao("perigo")} disabled={ocupado} onClick={() => executar("excluir")}>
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
