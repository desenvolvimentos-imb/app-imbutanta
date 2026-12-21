"use client";
// LINK DE REFERÊNCIA (feature 030): a referência sublinhada no texto. O clique NÃO navega: abre a janela de referência (pop-up) com só o trecho
// citado e, dentro dela, o botão "Abrir na Bíblia". O href real continua no `<a>` (sem JavaScript, ou com clique do meio/Ctrl, vai ao leitor).
// A janela só é montada no primeiro clique (muitos links numa página não criam muitos <dialog>). O texto vem por `carregarCapituloDaBiblia`
// (um capítulo por chamada, só autenticado). O catálogo e as versões vêm das versões publicadas, no próprio cliente (não atravessam a fronteira
// servidor/cliente); `aoAbrir` substitui a janela própria (usado por quem já tem uma única janela para a tela).
import { useCallback, useState, type ReactNode } from "react";
import { lerContextoPessoalDaBiblia } from "@/app/actions/biblia-sincronizacao";
import { createPortal } from "react-dom";
import { carregarCapituloDaBiblia } from "@/app/actions/biblia-capitulo";
import { JanelaReferencia, type CarregarCapitulo } from "@/components/biblia/JanelaReferencia";
import { enderecoDaReferencia } from "@/lib/biblia/enderecos";
import { catalogoPublicado, versoesPublicadas } from "@/lib/biblia/publicado";
import { VERSAO_PADRAO_DO_APP } from "@/lib/biblia/abertura";
import { formatarReferencia } from "@/lib/biblia/referencias";
import type { CapituloJson, ReferenciaPedida } from "@/lib/biblia/validacao";

const catalogo = catalogoPublicado();
const versoes = versoesPublicadas();

const carregar: CarregarCapitulo = async (versao, livro, capitulo) =>
  (await carregarCapituloDaBiblia(versao, livro, capitulo)) as CapituloJson | null;

type Props = {
  referencia: ReferenciaPedida;
  origem: string;
  versao?: string;
  aoAbrir?: (ref: ReferenciaPedida) => void;
  children: ReactNode;
};

export function LinkReferencia({ referencia, origem, versao, aoAbrir, children }: Props) {
  const [montada, setMontada] = useState(false);
  const [aberta, setAberta] = useState(false);
  const [pessoal, setPessoal] = useState<{ pessoaId: string; versaoPadrao: string } | undefined>();
  const fechar = useCallback(() => setAberta(false), []);
  return (
    <>
      <a
        href={enderecoDaReferencia(referencia, versao)}
        data-referencia-biblica={origem}
        aria-label={`Abrir ${formatarReferencia(referencia)}`}
        aria-haspopup="dialog"
        data-abre-janela=""
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          if (aoAbrir) return aoAbrir(referencia);
          if (!montada && versoes.length > 1) {
            // "Usar como padrão" só faz sentido com mais de uma versão; a consulta é uma vez por link e só devolve algo com aceite ativo.
            lerContextoPessoalDaBiblia().then((c) => c && setPessoal({ pessoaId: c.pessoaId, versaoPadrao: c.versaoPadrao ?? VERSAO_PADRAO_DO_APP }), () => {});
          }
          setMontada(true);
          setAberta(true);
        }}
        className="break-words rounded-sm text-marca underline decoration-dotted underline-offset-2 hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
      >
        {children}
      </a>
      {montada &&
        // Portal no <body>: o link vive dentro de <p>/<span>, onde <dialog>, <div>, <ol> não podem existir (erro de hidratação).
        createPortal(
        <JanelaReferencia
          referencia={aberta ? referencia : null}
          catalogo={catalogo}
          versoes={versoes}
          versaoPadrao={versao ?? pessoal?.versaoPadrao ?? VERSAO_PADRAO_DO_APP}
          pessoal={pessoal}
          carregarCapitulo={carregar}
          aoFechar={fechar}
        />,
        document.body,
      )}
    </>
  );
}
