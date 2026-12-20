"use client";
// INCLUIR REFERÊNCIA (feature 030, T034, FR-010/012): botão + seletor livro → capítulo → versículos que insere a referência na
// posição do cursor (ou no lugar da seleção). API CONTROLADA: quem escreve é o campo do chamador; este componente recebe o texto, a
// seleção e as anotações atuais e devolve o resultado por `aoInserir` (texto novo, cursor, anotações). Não grava nada, não lê o
// DOM do campo e não contém texto bíblico (só a estrutura do catálogo). Integração com os editores é T035.
// Teclado: Tab/Shift+Tab, setas nos selects, Enter confirma, Esc fecha e devolve o foco ao botão. Sem diálogo modal: o seletor abre
// na própria página, logo abaixo do botão.
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { LIVROS, type Catalogo } from "@/lib/biblia/catalogo";
import { inserirReferencia, referenciaConfirmavel, type ResultadoInclusao } from "@/lib/biblia/inclusao";
import { formatarReferencia } from "@/lib/biblia/referencias";
import type { Anotacao, ReferenciaPedida } from "@/lib/biblia/validacao";

export type InclusaoConfirmada = Extract<ResultadoInclusao, { ok: true }>;

export type PropsIncluirReferencia = {
  catalogo: Catalogo;
  /** Texto atual do campo. */
  texto: string;
  /** Seleção atual (UTF-16); cursor simples = início igual ao fim. O chamador guarda a última seleção do campo (o clique no botão tira o foco dele). */
  selecaoInicio: number;
  selecaoFim: number;
  anotacoes: readonly Anotacao[];
  /** Limite de caracteres do campo. */
  limite?: number;
  /** Recebe o texto novo, o cursor depois do rótulo e as anotações; o chamador atualiza o campo e devolve o foco a ele. */
  aoInserir: (r: InclusaoConfirmada) => void;
  /** Esc ou "Cancelar": o chamador devolve o foco ao campo, se quiser. */
  aoCancelar?: () => void;
  /** Nome do campo para o rótulo acessível do botão (ex.: "Corpo do aviso"). */
  nomeDoCampo?: string;
  desativado?: boolean;
  /** Só para testes de marcação: começa com o seletor aberto. */
  abertoInicial?: boolean;
  /** Só para testes: gerador de id da anotação. */
  novoId?: () => string;
};

const MENSAGENS_ERRO: Record<Extract<ResultadoInclusao, { ok: false }>["erro"], string> = {
  referencia_invalida: "Essa referência não existe. Confira o capítulo e os versículos.",
  limite_do_campo: "O texto ficaria maior que o limite do campo.",
  dentro_de_link: "Não dá para incluir dentro de um link. Mova o cursor para outro ponto.",
  selecao_invalida: "Não foi possível achar o ponto do cursor. Clique no campo e tente de novo.",
};

// ─── Opções do catálogo (puras, testáveis) ──────────────────────────────────────────────────────────────────────────

/** Livros que existem em alguma versão publicada, na ordem canônica. */
export const livrosDisponiveis = (c: Catalogo) => LIVROS.filter((l) => c.livroExiste(l.id));

/** Capítulos do livro em qualquer versão publicada, sem repetição e em ordem. */
export const capitulosDisponiveis = (c: Catalogo, livro: string): number[] =>
  [...new Set(c.versoes.flatMap((v) => c.capitulos(v, livro)))].sort((a, b) => a - b);

/** Números de versículo do capítulo em qualquer versão publicada, sem repetição e em ordem. */
export const versiculosDisponiveis = (c: Catalogo, livro: string, capitulo: number): number[] =>
  [...new Set(c.versoes.flatMap((v) => c.numeros(v, livro, capitulo) ?? []))].sort((a, b) => a - b);

/** Monta a referência pedida. `inicio` vazio = capítulo inteiro; `fim` vazio = só o versículo inicial. Devolve `null` se faltar livro ou capítulo. */
export function montarReferencia(livro: string, capitulo: number | null, inicio: number | null, fim: number | null): ReferenciaPedida | null {
  if (!livro || capitulo === null) return null;
  if (inicio === null) return { livro, trechos: [{ capitulo }] };
  return { livro, trechos: [{ capitulo, inicio, ...(fim !== null && fim !== inicio ? { fim } : {}) }] };
}

const paraNumero = (v: string): number | null => (v === "" ? null : Number(v));

// ─── Componente ─────────────────────────────────────────────────────────────────────────────────────────────────────

export function IncluirReferencia({
  catalogo,
  texto,
  selecaoInicio,
  selecaoFim,
  anotacoes,
  limite,
  aoInserir,
  aoCancelar,
  nomeDoCampo,
  desativado = false,
  abertoInicial = false,
  novoId,
}: PropsIncluirReferencia) {
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const [aberto, setAberto] = useState(abertoInicial);
  const [livro, setLivro] = useState("");
  const [capitulo, setCapitulo] = useState("");
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const livros = livrosDisponiveis(catalogo);
  const capitulos = livro ? capitulosDisponiveis(catalogo, livro) : [];
  const cap = paraNumero(capitulo);
  const versiculos = livro && cap !== null ? versiculosDisponiveis(catalogo, livro, cap) : [];
  const ini = paraNumero(inicio);
  const fins = ini === null ? [] : versiculos.filter((n) => n >= ini);

  const referencia = montarReferencia(livro, cap, ini, paraNumero(fim));
  const confirmavel = referencia !== null && referenciaConfirmavel(referencia, catalogo);

  const fechar = (cancelou: boolean) => {
    setAberto(false);
    setErro(null);
    botao.current?.focus();
    if (cancelou) aoCancelar?.();
  };

  const confirmar = () => {
    if (!referencia) return;
    const r = inserirReferencia({ texto, selecaoInicio, selecaoFim, referencia, anotacoes, catalogo, limite, novoId });
    if (!r.ok) {
      setErro(MENSAGENS_ERRO[r.erro]);
      return;
    }
    setAberto(false);
    setErro(null);
    setLivro("");
    setCapitulo("");
    setInicio("");
    setFim("");
    aoInserir(r);
  };

  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      fechar(true);
    } else if (e.key === "Enter" && e.target instanceof HTMLSelectElement && confirmavel) {
      e.preventDefault();
      confirmar();
    }
  };

  const trocarLivro = (v: string) => {
    setLivro(v);
    setCapitulo("");
    setInicio("");
    setFim("");
    setErro(null);
  };
  const trocarCapitulo = (v: string) => {
    setCapitulo(v);
    setInicio("");
    setFim("");
    setErro(null);
  };
  const trocarInicio = (v: string) => {
    setInicio(v);
    setFim("");
    setErro(null);
  };

  const painel = `${id}-painel`;
  return (
    <div className="flex flex-col gap-2">
      <button
        ref={botao}
        type="button"
        disabled={desativado}
        aria-expanded={aberto}
        aria-controls={painel}
        aria-label={nomeDoCampo ? `Incluir referência em ${nomeDoCampo}` : undefined}
        onClick={() => (aberto ? fechar(true) : setAberto(true))}
        className={`${classesBotao("link")} self-start`}
      >
        Incluir referência
      </button>

      {aberto && (
        <div
          id={painel}
          role="group"
          aria-label="Incluir referência bíblica"
          onKeyDown={teclas}
          className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-livro`} className={CLASSES_ROTULO}>
              Livro
            </label>
            <select id={`${id}-livro`} value={livro} onChange={(e) => trocarLivro(e.target.value)} className={CLASSES_CAMPO} autoFocus>
              <option value="">Escolha o livro</option>
              {livros.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-capitulo`} className={CLASSES_ROTULO}>
              Capítulo
            </label>
            <select id={`${id}-capitulo`} value={capitulo} disabled={!livro} onChange={(e) => trocarCapitulo(e.target.value)} className={CLASSES_CAMPO}>
              <option value="">Escolha o capítulo</option>
              {capitulos.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor={`${id}-inicio`} className={CLASSES_ROTULO}>
                Do versículo
              </label>
              <select id={`${id}-inicio`} value={inicio} disabled={cap === null} onChange={(e) => trocarInicio(e.target.value)} className={CLASSES_CAMPO}>
                <option value="">Capítulo inteiro</option>
                {versiculos.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor={`${id}-fim`} className={CLASSES_ROTULO}>
                Até o versículo
              </label>
              <select id={`${id}-fim`} value={fim} disabled={ini === null} onChange={(e) => { setFim(e.target.value); setErro(null); }} className={CLASSES_CAMPO}>
                <option value="">Só esse versículo</option>
                {fins.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className={CLASSES_DICA} aria-live="polite">
            {referencia && confirmavel ? `Vai inserir: ${formatarReferencia(referencia)}` : "Escolha livro e capítulo; os versículos são opcionais."}
          </p>
          {erro && (
            <p role="alert" className={CLASSES_ERRO}>
              {erro}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" disabled={!confirmavel} onClick={confirmar} className={classesBotao("primario")}>
              Inserir
            </button>
            <button type="button" onClick={() => fechar(true)} className={classesBotao("secundario")}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
