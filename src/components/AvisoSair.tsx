"use client";
// Avisa antes de perder o que foi escrito e ainda não foi salvo. Com `alterado` verdadeiro: (1) fechar a aba ou recarregar
// mostra a pergunta do próprio navegador (`beforeunload`); (2) tocar num link do app abre a confirmação abaixo; (3) o botão
// Voltar do navegador também, por uma entrada "sentinela" no histórico (a primeira volta cai nela e a confirmação decide
// se a volta continua). Sem alteração este componente não faz nada. A confirmação é um `<dialog>` com os dois botões.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { JANELA_DE_CONFIRMACAO } from "@/components/padroes/janela";

type Pendente = { tipo: "link"; href: string } | { tipo: "voltar" };

const BOTAO =
  "inline-flex min-h-12 items-center justify-center rounded-lg border px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

export function AvisoSair({ alterado }: { alterado: boolean }) {
  const router = useRouter();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const saindo = useRef(false);

  // 1) Fechar a aba / recarregar.
  useEffect(() => {
    if (!alterado) return;
    function antes(e: BeforeUnloadEvent) {
      if (saindo.current) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, [alterado]);

  // 2) Links internos (captura, antes do Link do Next).
  useEffect(() => {
    if (!alterado) return;
    function clique(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const ancora = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!ancora || ancora.target === "_blank" || ancora.hasAttribute("download")) return;
      const url = new URL(ancora.href, window.location.href);
      if (url.origin !== window.location.origin) return; // link de fora: o `beforeunload` cuida
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setPendente({ tipo: "link", href: url.pathname + url.search + url.hash });
    }
    document.addEventListener("click", clique, true);
    return () => document.removeEventListener("click", clique, true);
  }, [alterado]);

  // 3) Botão Voltar: entrada sentinela com o MESMO estado do histórico (o Next recarrega a página se o estado faltar).
  useEffect(() => {
    if (!alterado) return;
    window.history.pushState(window.history.state, "", window.location.href);
    function voltou() {
      if (saindo.current) return;
      window.history.pushState(window.history.state, "", window.location.href);
      setPendente({ tipo: "voltar" });
    }
    window.addEventListener("popstate", voltou);
    return () => window.removeEventListener("popstate", voltou);
  }, [alterado]);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (pendente && !d.open) d.showModal();
    if (!pendente && d.open) d.close();
  }, [pendente]);

  function sair() {
    const destino = pendente;
    saindo.current = true;
    setPendente(null);
    if (destino?.tipo === "link") router.push(destino.href);
    // A volta já feita caiu na entrada original; a sentinela ficou à frente: duas entradas para sair da tela.
    else window.history.go(-2);
  }

  return (
    <dialog
      ref={dialogo}
      onCancel={(e) => {
        e.preventDefault();
        setPendente(null);
      }}
      aria-labelledby="aviso-sair-titulo"
      className={`${JANELA_DE_CONFIRMACAO} rounded-xl border border-slate-500 bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-900/50`}
    >
      <h2 id="aviso-sair-titulo" className="text-xl font-bold text-blue-950">
        Sair sem salvar?
      </h2>
      <p className="mt-2 text-base">Você tem alterações que ainda não foram salvas. Se sair agora, elas serão perdidas.</p>
      <div className="mt-4 flex flex-col gap-3">
        <button type="button" onClick={() => setPendente(null)} className={`${BOTAO} border-blue-900 bg-blue-900 text-white hover:bg-blue-800`}>
          Continuar editando
        </button>
        <button type="button" onClick={sair} className={`${BOTAO} border-slate-500 bg-white text-slate-900 hover:bg-slate-100`}>
          Sair sem salvar
        </button>
      </div>
    </dialog>
  );
}
