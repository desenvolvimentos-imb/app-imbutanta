"use client";
// Os sinais de "toque recebido, a tela está a caminho" (funcionalidade 023, ADR 0032). UM componente, montado uma vez no layout
// raiz, cobre TODOS os links do app (barra inferior, menu lateral, abas, menu da pessoa, sino, cartões, resultados de busca):
//  1. marca de carregando: no clique liga `data-carregando` no <a> tocado (o visual é CSS em globals.css), no mesmo quadro;
//  2. barra de progresso no topo: só aparece se a navegação passar de 150 ms; completa e some quando a tela chega;
//  3. aviso a leitor de tela: UMA região `role="status"`, "Carregando…" e "Carregada", só quando a barra aparece (navegação lenta).
// A tela de destino "chegou" quando o caminho ou a busca do endereço mudam. Nada aqui lê ou grava dados: só muda o que aparece.
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { definirDestinoLento } from "./destino-lento";
import { ATRASO_DA_BARRA_MS, TETO_DOS_SINAIS_MS, TEXTO_CARREGADO, TEXTO_CARREGANDO, ehNavegacaoInterna, proximaFase, type Fase, type Passo } from "@/lib/navegacao/carregamento";

const DURACAO_DE_COMPLETAR_MS = 400;

/** Informa o endereço atual (caminho + busca) a cada mudança. Fica em <Suspense> porque `useSearchParams` exige. */
function ObservadorDeEndereco({ aoEndereco }: { aoEndereco: (chave: string) => void }) {
  const caminho = usePathname();
  const busca = useSearchParams().toString();
  useEffect(() => {
    aoEndereco(busca ? `${caminho}?${busca}` : caminho);
  }, [caminho, busca, aoEndereco]);
  return null;
}

export function SinalDeNavegacao() {
  const [fase, setFase] = useState<Fase>("parada");
  const [anuncio, setAnuncio] = useState("");
  const enderecoAtual = useRef<string | null>(null);
  const faseRef = useRef<Fase>("parada");
  const marcado = useRef<Element | null>(null);
  const destino = useRef<string | null>(null); // caminho para onde a pessoa está indo
  const temporizadores = useRef<{ atraso?: number; teto?: number; completar?: number }>({});

  const mudarFase = useCallback((passo: Passo) => {
    const nova = proximaFase(faseRef.current, passo);
    faseRef.current = nova;
    setFase(nova);
    return nova;
  }, []);

  const limparMarca = useCallback(() => {
    marcado.current?.removeAttribute("data-carregando");
    marcado.current = null;
  }, []);

  const limparTemporizadores = useCallback(() => {
    window.clearTimeout(temporizadores.current.atraso);
    window.clearTimeout(temporizadores.current.teto);
  }, []);

  /** A tela de destino chegou (ou a navegação foi abandonada): completa a barra, tira a marca e avisa uma vez. */
  const encerrar = useCallback(
    (passo: "chegou" | "abandonar") => {
      if (faseRef.current === "parada") return;
      limparTemporizadores();
      limparMarca();
      definirDestinoLento(null);
      const eraVisivel = faseRef.current === "avancando";
      const nova = mudarFase(passo);
      if (eraVisivel) setAnuncio(TEXTO_CARREGADO);
      window.clearTimeout(temporizadores.current.completar);
      if (nova === "completando") temporizadores.current.completar = window.setTimeout(() => mudarFase("terminou-de-completar"), DURACAO_DE_COMPLETAR_MS);
    },
    [limparMarca, limparTemporizadores, mudarFase],
  );

  /** A primeira chamada só registra onde a pessoa está; as seguintes, quando mudam o endereço, são a tela de destino chegando. */
  const aoEndereco = useCallback(
    (chave: string) => {
      const antes = enderecoAtual.current;
      enderecoAtual.current = chave;
      if (antes !== null && antes !== chave) encerrar("chegou");
    },
    [encerrar],
  );

  const iniciar = useCallback(
    (ancora: Element | null, caminhoDeDestino: string) => {
      limparTemporizadores();
      window.clearTimeout(temporizadores.current.completar);
      limparMarca();
      if (ancora) {
        ancora.setAttribute("data-carregando", "");
        marcado.current = ancora;
      }
      destino.current = caminhoDeDestino;
      mudarFase("iniciar");
      temporizadores.current.atraso = window.setTimeout(() => {
        if (mudarFase("passou-o-atraso") === "avancando") {
          setAnuncio(TEXTO_CARREGANDO);
          definirDestinoLento(destino.current); // é a hora de mostrar o esqueleto
        }
      }, ATRASO_DA_BARRA_MS);
      // Teto de segurança: se o endereço nunca mudar, os sinais não ficam para sempre.
      temporizadores.current.teto = window.setTimeout(() => encerrar("abandonar"), TETO_DOS_SINAIS_MS);
    },
    [encerrar, limparMarca, limparTemporizadores, mudarFase],
  );

  useEffect(() => {
    function aoClicar(e: MouseEvent) {
      const ancora = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!ancora || ancora.hasAttribute("data-sem-marca")) return;
      const valido = ehNavegacaoInterna(
        {
          botao: e.button,
          teclaModificadora: e.ctrlKey || e.metaKey || e.shiftKey || e.altKey,
          href: ancora.getAttribute("href"),
          alvo: ancora.getAttribute("target"),
          baixar: ancora.hasAttribute("download"),
          atual: ancora.getAttribute("aria-current") === "page" || ancora.hasAttribute("data-abre-janela"), // links que abrem pop-up (referência bíblica) não navegam
        },
        window.location.origin,
        window.location.href,
      );
      if (valido) iniciar(ancora, new URL(ancora.getAttribute("href") ?? "", window.location.href).pathname);
    }
    // Voltar e avançar do navegador também são navegações (sem item tocado, só a barra).
    // (Só se o endereço mudou de verdade: um `popstate` de âncora `#` não é navegação.)
    const aoVoltar = () => {
      if (window.location.pathname + window.location.search !== enderecoAtual.current) iniciar(null, window.location.pathname);
    };
    const aoSair = () => {
      limparTemporizadores();
      limparMarca();
      definirDestinoLento(null);
    };
    document.addEventListener("click", aoClicar, true);
    window.addEventListener("popstate", aoVoltar);
    window.addEventListener("pagehide", aoSair);
    return () => {
      document.removeEventListener("click", aoClicar, true);
      window.removeEventListener("popstate", aoVoltar);
      window.removeEventListener("pagehide", aoSair);
    };
  }, [iniciar, limparMarca, limparTemporizadores]);

  return (
    <>
      <Suspense fallback={null}>
        <ObservadorDeEndereco aoEndereco={aoEndereco} />
      </Suspense>
      <div aria-hidden="true" data-testid="barra-de-navegacao" data-fase={fase} className="barra-de-navegacao" />
      {/* `<div>`, não `<p>`: testes antigos buscam `p[role=status]` para a mensagem da própria tela. */}
      <div role="status" aria-live="polite" data-testid="anuncio-de-navegacao" className="sr-only">
        {anuncio}
      </div>
    </>
  );
}
