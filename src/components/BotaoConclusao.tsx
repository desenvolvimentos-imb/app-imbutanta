"use client";
// O botão de concluir o estudo (feature 017, RF-001 a RF-007, RF-027). Fica na barra fixa de ação do pé da tela (021: no celular a barra
// de navegação dá lugar a ela; no computador é a fileira de botões ao fim do estudo), junto do "Fazer quiz" que a leitura passa em `children`.
// NUNCA mostra "Concluído" antes de o banco guardar (RF-006): ao tocar, o botão fica em "Salvando…" e só depois da resposta troca de estado;
// se falhar, mostra o erro e mantém o estado anterior. Toque duplo não duplica: enquanto salva, novos toques são ignorados (e o banco, de
// qualquer modo, aceita no máximo uma conclusão por pessoa e estudo).
import { useState, useTransition, type ReactNode } from "react";
import { alternarConclusao } from "@/app/(app)/estudos/acoes";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { MarcaConcluido } from "@/components/MarcaConcluido";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { formatarDataEstudo } from "@/lib/estudos/datas";

export function BotaoConclusao({
  estudoId,
  concluidoEm: inicial,
  editadoEm,
  children,
}: {
  estudoId: string;
  /** Data da conclusão da pessoa neste estudo, ou nulo. */
  concluidoEm: string | null;
  /** Última edição do conteúdo do estudo, para o aviso "Editado depois de concluir". */
  editadoEm: string | null;
  /** Outras ações da barra (o link "Fazer quiz"), já montadas pela leitura. Ficam depois do botão de concluir. */
  children?: ReactNode;
}) {
  const [concluidoEm, setConcluidoEm] = useState<string | null>(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState("");
  const [pendente, iniciar] = useTransition();

  const concluido = concluidoEm !== null;
  const editadoDepois = concluido && editadoEm !== null && new Date(editadoEm).getTime() > new Date(concluidoEm).getTime();

  function tocar() {
    if (pendente) return;
    setErro(null);
    const acao = concluido ? "desmarcar" : "marcar";
    iniciar(async () => {
      let r: Awaited<ReturnType<typeof alternarConclusao>>;
      try {
        r = await alternarConclusao(estudoId, acao);
      } catch {
        // Sem internet a chamada nem chega ao servidor: mesmo erro, mesmo estado anterior.
        r = { ok: false, erro: "Não foi possível guardar agora. Verifique sua internet." };
      }
      if (!r.ok) {
        // Estado anterior mantido: nada de "concluído" sem estar guardado.
        setErro(r.erro);
        setAnuncio(r.erro);
        return;
      }
      setConcluidoEm(r.concluidoEm);
      setAnuncio(r.concluidoEm ? "Estudo marcado como concluído." : "Conclusão desmarcada.");
    });
  }

  return (
    <>
      {(concluido || editadoDepois || erro) && (
        <div className="flex flex-col gap-3" data-testid="conclusao-estudo">
          {concluido && (
            <p className="flex flex-wrap items-center gap-2 text-base text-tinta" data-testid="estado-conclusao">
              <MarcaConcluido data={formatarDataEstudo(concluidoEm)} />
            </p>
          )}
          {editadoDepois && editadoEm && (
            <p className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base text-atencao-texto" data-testid="aviso-editado-depois">
              <Icone nome="alerta" tamanho={22} className="mt-px" />
              <span>
                <strong>Editado depois de concluir</strong> em {formatarDataEstudo(editadoEm)}. Você pode reler.
              </span>
            </p>
          )}
          {erro && (
            <p role="alert" className="flex items-start gap-2.5 rounded-controle border-2 border-erro bg-erro-fundo p-3 text-base font-medium text-erro-texto" data-testid="erro-conclusao">
              <Icone nome="alerta" tamanho={22} className="mt-px" />
              <span>{erro} Toque no botão para tentar de novo.</span>
            </p>
          )}
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {anuncio}
      </p>
      <BarraDeAcao>
        <button
          type="button"
          onClick={tocar}
          aria-disabled={pendente}
          aria-busy={pendente}
          data-testid="botao-conclusao"
          className={`${classesBotao(concluido ? "secundario" : "primario", "formulario")} ${pendente ? "opacity-70" : ""}`}
        >
          {pendente ? "Salvando…" : concluido ? "Desmarcar conclusão" : "Marcar como concluído"}
        </button>
        {children}
      </BarraDeAcao>
    </>
  );
}
