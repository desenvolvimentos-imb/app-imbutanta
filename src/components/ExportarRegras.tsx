"use client";
// Exportar as regras para uma IA externa (006, RF-027 a RF-031): baixar o arquivo de regras (gerado no
// navegador) ou copiar o prompt pronto. O aviso de privacidade aparece ANTES dos botões. Nada é enviado a
// nenhum serviço: o líder faz a ponte levando o texto à IA que escolher.
import { useRef, useState } from "react";
import { classesBotao } from "./estilos-botao";

type Props = { nomeDoArquivo: string; texto: string; prompt: string; origem: string };

export const AVISO_DE_IA_EXTERNA =
  "Ao copiar este texto, você vai levá-lo para uma inteligência artificial fora do aplicativo. Ele contém só as regras, sem nenhum dado de pessoas. Não acrescente nomes de participantes ao pedir alterações.";

export function ExportarRegras({ nomeDoArquivo, texto, prompt, origem }: Props) {
  const [copiado, setCopiado] = useState<"" | "sim" | "manual">("");
  const caixa = useRef<HTMLTextAreaElement>(null);

  function baixar() {
    const url = URL.createObjectURL(new Blob([texto], { type: "application/json;charset=utf-8" }));
    const ancora = document.createElement("a");
    ancora.href = url;
    ancora.download = nomeDoArquivo;
    ancora.click();
    URL.revokeObjectURL(url);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiado("sim");
    } catch {
      // Sem permissão de área de transferência: o texto fica selecionado para copiar à mão.
      caixa.current?.focus();
      caixa.current?.select();
      setCopiado("manual");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p role="note" className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950">
        <span aria-hidden="true">⚠ </span>{AVISO_DE_IA_EXTERNA}
      </p>
      <p className="text-base text-slate-800">Origem do conteúdo: <strong>{origem}</strong>.</p>

      <section aria-labelledby="titulo-arquivo" className="flex flex-col gap-2">
        <h2 id="titulo-arquivo" className="text-xl font-semibold">Arquivo de regras</h2>
        <p className="text-base">Um arquivo JSON com as regras, para guardar ou enviar a uma IA que aceite arquivos.</p>
        <button type="button" onClick={baixar} className={classesBotao("primario")}>Baixar o arquivo de regras</button>
      </section>

      <section aria-labelledby="titulo-prompt" className="flex flex-col gap-2">
        <h2 id="titulo-prompt" className="text-xl font-semibold">Texto pronto para a IA (prompt)</h2>
        <p className="text-base">
          O texto explica o contexto, o formato e os tipos de regra, e já inclui o arquivo. Depois de colá-lo na IA, escreva o que você
          quer mudar no lugar de <strong>{">>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<"}</strong>.
        </p>
        <p className="text-sm text-slate-700">{AVISO_DE_IA_EXTERNA}</p>
        <button type="button" onClick={copiar} className={classesBotao("primario")}>Copiar o prompt</button>
        {copiado === "sim" && <p role="status" className="rounded-lg border border-green-900 bg-green-50 p-3 text-base text-green-950"><span aria-hidden="true">✓ </span>Prompt copiado. Cole na IA e preencha o seu pedido no final.</p>}
        {copiado === "manual" && <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">Não foi possível copiar automaticamente. O texto está selecionado: use o atalho de copiar do seu aparelho.</p>}
        <label htmlFor="prompt-texto" className="text-base font-medium">Texto do prompt</label>
        <textarea id="prompt-texto" ref={caixa} readOnly value={prompt} rows={10}
                  className="rounded-lg border border-slate-500 bg-white p-3 font-mono text-sm focus:outline-3 focus:outline-offset-2 focus:outline-blue-700" />
      </section>
    </div>
  );
}
