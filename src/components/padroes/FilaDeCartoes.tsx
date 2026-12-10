"use client";
// Fila de cartões com busca por nome e "Mostrar mais" (022): para telas em que a decisão é o centro e a fila costuma ser curta
// (cadastros pendentes, pedidos de entrada) ou em que cada pessoa tem um formulário (aptidões, respostas de disponibilidade).
// Cada tela desenha o seu cartão; aqui ficam só a busca (a partir de `buscaMinima` itens), o corte em "as primeiras N" e a
// âncora: se o endereço aponta para um item ainda escondido (#corrigir-<id>), a fila abre até ele.
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { buscar, paginar, PASSO_FILA } from "@/lib/pessoas/lista";

type Props<T extends { id: string; nome: string }> = {
  itens: T[];
  /** Desenha UM item; deve devolver o <li>. */
  renderizar: (item: T) => ReactNode;
  /** Nome da lista para leitor de tela. */
  rotulo: string;
  /** Nome do botão, ex.: "Mostrar mais pedidos". */
  rotuloMais: string;
  rotuloDaBusca?: string;
  buscaMinima?: number;
  passo?: number;
  /** Texto do hash (sem #) que leva a este item, para a fila abrir até ele. */
  ancora?: (item: T) => string;
  /** Classes da lista (por padrão, a grade de cartões de 1, 2 e 3 colunas). */
  className?: string;
};

export function FilaDeCartoes<T extends { id: string; nome: string }>({
  itens,
  renderizar,
  rotulo,
  rotuloMais,
  rotuloDaBusca = "Buscar pessoa por nome",
  buscaMinima = 6,
  passo = PASSO_FILA,
  ancora,
  className = "grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3",
}: Props<T>) {
  const idBusca = useId();
  const [termo, setTermo] = useState("");
  const [quantidade, setQuantidade] = useState(passo);
  const resultado = useMemo(() => buscar(itens, termo), [itens, termo]);
  const { visiveis, restantes } = paginar(resultado, quantidade);

  useEffect(() => {
    if (!ancora) return;
    const abrirAte = () => {
      const alvo = window.location.hash.slice(1);
      const posicao = alvo ? itens.findIndex((i) => ancora(i) === alvo) : -1;
      if (posicao >= 0) setQuantidade((q) => Math.max(q, posicao + 1));
    };
    abrirAte();
    window.addEventListener("hashchange", abrirAte);
    return () => window.removeEventListener("hashchange", abrirAte);
  }, [itens, ancora]);

  return (
    <div className="flex flex-col gap-3">
      {itens.length >= buscaMinima && (
        <div>
          <label htmlFor={idBusca} className="sr-only">
            {rotuloDaBusca}
          </label>
          <input
            id={idBusca}
            type="search"
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value);
              setQuantidade(passo);
            }}
            placeholder={rotuloDaBusca}
            autoComplete="off"
            className="min-h-12 w-full rounded-controle border-2 border-borda-controle bg-superficie px-3.5 text-base text-tinta focus:outline-3 focus:outline-offset-2 focus:outline-marca lg:max-w-md"
          />
        </div>
      )}
      {itens.length >= buscaMinima && (
        <p role="status" className="text-sm text-tinta-suave">
          {resultado.length === 0 ? "Ninguém corresponde à busca." : `Mostrando ${visiveis.length} de ${resultado.length}.`}
        </p>
      )}
      <ul aria-label={rotulo} className={className}>
        {visiveis.map((i) => renderizar(i))}
      </ul>
      {restantes > 0 && (
        <button type="button" onClick={() => setQuantidade((q) => q + passo)} className={`${classesBotao("secundario")} lg:w-auto lg:self-start`}>
          {rotuloMais}
        </button>
      )}
    </div>
  );
}
