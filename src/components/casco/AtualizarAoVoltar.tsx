"use client";
// Mantém a contagem do sino em dia sem consultar o servidor continuamente (RF-014). O casco (layout) não é refeito a cada navegação, então pede as
// contagens de novo em dois momentos: (1) quando a pessoa volta à aba ou ao aplicativo e (2) quando navega, sempre no máximo uma vez a cada 30
// segundos (`devoAtualizar`). Ao SAIR da tela "Avisos" atualiza na hora, porque abrir um aviso acabou de baixar a contagem. Não desenha nada.
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { devoAtualizar } from "@/lib/avisos/sino";

const naTelaDeAvisos = (caminho: string | null) => caminho === "/avisos" || (caminho?.startsWith("/avisos/") ?? false);

export function AtualizarAoVoltar() {
  const roteador = useRouter();
  const caminho = usePathname();
  const ultima = useRef<number | null>(null);
  const caminhoAnterior = useRef<string | null>(caminho);

  // Volta à aba ou ao aplicativo.
  useEffect(() => {
    // Começa em "agora": a tela acabou de ser carregada, então já está em dia.
    ultima.current = Date.now();
    function aoMudarVisibilidade() {
      if (document.visibilityState !== "visible") return;
      const agora = Date.now();
      if (!devoAtualizar(ultima.current, agora)) return;
      ultima.current = agora;
      roteador.refresh();
    }
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => document.removeEventListener("visibilitychange", aoMudarVisibilidade);
  }, [roteador]);

  // Navegação dentro do app.
  useEffect(() => {
    const anterior = caminhoAnterior.current;
    caminhoAnterior.current = caminho;
    if (anterior === caminho) return;
    const agora = Date.now();
    if (!naTelaDeAvisos(anterior) && !devoAtualizar(ultima.current, agora)) return;
    ultima.current = agora;
    roteador.refresh();
  }, [caminho, roteador]);

  return null;
}
