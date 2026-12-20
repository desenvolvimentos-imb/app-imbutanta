// Sem "use client": serve a renderizadores de servidor e de cliente (sem hooks; `aoAbrir` só existe no cliente).
// Transforma as referências de um TEXTO SIMPLES em links (feature 030, FR-005/006). Tudo vira elemento React (texto escapado; nunca
// há HTML bruto). Cada link é um `<a href="/biblia?...">` (`LinkReferencia`): o clique abre a JANELA de referência com só o trecho citado, sem
// sair da tela; `aoAbrir` (opcional) substitui a janela própria do link. Não use dentro de outro link, botão ou rótulo: cartões devem separar a ação "Abrir" da região do texto.
// Texto que já é link http(s)/mailto não passa por aqui (o interpretador de avisos os preserva antes) e endereços soltos no texto
// são ignorados pelo reconhecimento.
import { Fragment, type ReactNode } from "react";
import { aplicarAnotacoes } from "@/lib/biblia/anotacoes";
import type { Catalogo } from "@/lib/biblia/catalogo";
import { LinkReferencia } from "@/components/biblia/LinkReferencia";
import type { Anotacao, ReferenciaPedida } from "@/lib/biblia/validacao";

export type PropsTextoComReferencias = {
  texto: string;
  /** Catálogo das versões publicadas. Vazio/ausente = nenhum link (nada publicado ainda). */
  catalogo: Catalogo | null | undefined;
  /** Anotações editoriais deste texto (offsets relativos a `texto`). */
  anotacoes?: readonly Anotacao[];
  /** Preferência de versão do leitor, repassada ao endereço. */
  versao?: string;
  aoAbrir?: (ref: ReferenciaPedida) => void;
};

export function TextoComReferencias({ texto, catalogo, anotacoes = [], versao, aoAbrir }: PropsTextoComReferencias): ReactNode {
  if (!catalogo || catalogo.versoes.length === 0) return texto;
  const segmentos = aplicarAnotacoes(texto, anotacoes, catalogo);
  if (segmentos.length === 0) return texto;
  const partes: ReactNode[] = [];
  let cursor = 0;
  segmentos.forEach((s, i) => {
    if (s.inicio > cursor) partes.push(texto.slice(cursor, s.inicio));
    partes.push(
      <LinkReferencia key={i} referencia={s.referencia} origem={s.origem} versao={versao} aoAbrir={aoAbrir}>
        {s.texto}
      </LinkReferencia>,
    );
    cursor = s.fim;
  });
  if (cursor < texto.length) partes.push(texto.slice(cursor));
  return partes.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}
