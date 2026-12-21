"use client";
// Campo de texto do aviso, com três botões que inserem a marcação (Negrito, Lista, Link). O texto é
// guardado como Markdown simples; o que aparece para os leitores sai de `TextoAviso`, que nunca
// interpreta HTML. Rótulo sempre visível, erro e ajuda ligados ao campo (aria-describedby), alvo ≥ 44 px.
import { useRef, useState } from "react";
import { ReferenciaNoCampo } from "@/components/biblia/ReferenciaNoCampo";
import { useReferenciaNoCampo } from "@/components/biblia/useReferenciaNoCampo";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MAX_TEXTO } from "@/lib/avisos/validacao";
import type { Anotacao } from "@/lib/biblia/validacao";

const BOTAO =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-controle border border-borda-controle bg-superficie px-3 text-base font-bold text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca";

export function EditorTexto({
  nome = "texto",
  rotulo = "Texto",
  defaultValue = "",
  erro,
  titulos = false,
  italico = false,
  limite = MAX_TEXTO,
  obrigatorio = true,
  aoMudar,
  referencias = false,
  anotacoesIniciais,
  aoMudarAnotacoes,
}: {
  nome?: string;
  rotulo?: string;
  defaultValue?: string;
  erro?: string;
  /** Mostra o botão Título (insere `## ` no começo da linha). Desligado por padrão: o aviso não tem título interno. */
  titulos?: boolean;
  /** Mostra o botão Itálico (envolve a seleção com `*`). Desligado por padrão. */
  italico?: boolean;
  /** Tamanho máximo mostrado no contador. */
  limite?: number;
  obrigatorio?: boolean;
  /** Chamado a cada mudança do texto (quem guarda o texto fora do formulário, como o editor de estudos). */
  aoMudar?: (texto: string) => void;
  /** Opt-in (feature 030): mostra "Incluir referência" abaixo do campo. Só para texto de prosa; some sozinho se não há versão publicada. */
  referencias?: boolean;
  /** Anotações já guardadas do texto ("Manter como texto" etc.), para viajarem de volta no formulário ao salvar. */
  anotacoesIniciais?: readonly Anotacao[];
  /** Recebe as anotações das referências incluídas (offsets do texto atual). Também seguem no campo oculto `<nome>-anotacoes`. */
  aoMudarAnotacoes?: (anotacoes: Anotacao[]) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tamanho, setTamanho] = useState(defaultValue.length);
  const idErro = `${nome}-erro`;
  const idAjuda = `${nome}-ajuda`;
  const referencia = useReferenciaNoCampo({ campoRef: ref, ativo: referencias, textoInicial: defaultValue, anotacoesIniciais, aoMudarAnotacoes });

  /** Troca o trecho [inicio, fim) e deixa [selIni, selFim) selecionado; avisa o React (contador). */
  function substituir(inicio: number, fim: number, novo: string, selIni: number, selFim: number) {
    const campo = ref.current;
    if (!campo) return;
    campo.focus();
    campo.setRangeText(novo, inicio, fim, "end");
    campo.setSelectionRange(selIni, selFim);
    setTamanho(campo.value.length);
    aoMudar?.(campo.value);
    referencia.sincronizar(); // setRangeText não emite `input`: reajusta as anotações das referências
  }

  function titulo() {
    const campo = ref.current;
    if (!campo) return;
    const { selectionStart: a, value } = campo;
    const inicio = value.lastIndexOf("\n", a - 1) + 1;
    if (value.startsWith("## ", inicio)) return;
    substituir(inicio, inicio, "## ", a + 3, a + 3);
  }

  function italicoNaSelecao() {
    const campo = ref.current;
    if (!campo) return;
    const { selectionStart: a, selectionEnd: b, value } = campo;
    const trecho = value.slice(a, b) || "texto";
    substituir(a, b, `*${trecho}*`, a + 1, a + 1 + trecho.length);
  }

  function negrito() {
    const campo = ref.current;
    if (!campo) return;
    const { selectionStart: a, selectionEnd: b, value } = campo;
    const trecho = value.slice(a, b) || "texto";
    substituir(a, b, `**${trecho}**`, a + 2, a + 2 + trecho.length);
  }

  function lista() {
    const campo = ref.current;
    if (!campo) return;
    const { selectionStart: a, selectionEnd: b, value } = campo;
    const inicio = value.lastIndexOf("\n", a - 1) + 1;
    const fimLinhaBruto = value.indexOf("\n", b);
    const fim = fimLinhaBruto === -1 ? value.length : fimLinhaBruto;
    const linhas = value.slice(inicio, fim).split("\n");
    const novo = linhas.map((l) => (l.trim() === "" && linhas.length > 1 ? l : `- ${l.replace(/^[-*]\s+/, "")}`)).join("\n");
    substituir(inicio, fim, novo, inicio, inicio + novo.length);
  }

  function link() {
    const campo = ref.current;
    if (!campo) return;
    const { selectionStart: a, selectionEnd: b, value } = campo;
    const texto = window.prompt("Texto do link", value.slice(a, b) || "");
    if (texto === null || texto.trim() === "") return;
    const endereco = window.prompt("Endereço do link (começa com https://)", "https://");
    if (endereco === null || endereco.trim() === "") return;
    const marcado = `[${texto.trim()}](${endereco.trim()})`;
    substituir(a, b, marcado, a + marcado.length, a + marcado.length);
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={nome} className={CLASSES_ROTULO}>
        {rotulo}
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Formatação do texto">
        {titulos && (
          <button type="button" className={BOTAO} onClick={titulo}>
            <strong aria-hidden="true">T</strong>
            <span className="ml-1 text-sm font-medium">Título</span>
          </button>
        )}
        <button type="button" className={BOTAO} onClick={negrito}>
          <strong aria-hidden="true">N</strong>
          <span className="ml-1 text-sm font-medium">Negrito</span>
        </button>
        {italico && (
          <button type="button" className={BOTAO} onClick={italicoNaSelecao}>
            <em aria-hidden="true">I</em>
            <span className="ml-1 text-sm font-medium">Itálico</span>
          </button>
        )}
        <button type="button" className={BOTAO} onClick={lista}>
          <span aria-hidden="true">•</span>
          <span className="ml-1 text-sm font-medium">Lista</span>
        </button>
        <button type="button" className={BOTAO} onClick={link}>
          <span aria-hidden="true" className="font-bold">@</span>
          <span className="ml-1 text-sm font-medium">Link</span>
        </button>
      </div>
      <textarea
        ref={ref}
        id={nome}
        name={nome}
        required={obrigatorio}
        rows={10}
        defaultValue={defaultValue}
        onChange={(e) => {
          setTamanho(e.currentTarget.value.length);
          aoMudar?.(e.currentTarget.value);
        }}
        aria-invalid={erro ? true : undefined}
        aria-describedby={[erro ? idErro : null, idAjuda].filter(Boolean).join(" ")}
        className={`${CLASSES_CAMPO} min-h-48 py-3`}
      />
      {referencias && <ReferenciaNoCampo controle={referencia} nome={nome} nomeDoCampo={rotulo} limite={limite} />}
      <p id={idAjuda} className={`${CLASSES_DICA} flex flex-wrap justify-between gap-2`}>
        <span>Use os botões para {titulos ? "título, " : ""}negrito, {italico ? "itálico, " : ""}lista e link. Marcas de código (como {"<script>"}) não são aceitas.</span>
        <span aria-live="polite">
          {tamanho.toLocaleString("pt-BR")} de {limite.toLocaleString("pt-BR")}
        </span>
      </p>
      {erro && (
        <p id={idErro} className={CLASSES_ERRO}>
          {erro}
        </p>
      )}
    </div>
  );
}
