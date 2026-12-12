"use client";
// Exportar as regras para uma IA externa (006, RF-027 a RF-031): baixar o arquivo de regras (gerado no
// navegador) ou copiar o prompt pronto. O aviso de privacidade aparece ANTES dos botões. Nada é enviado a
// nenhum serviço: o líder faz a ponte levando o texto à IA que escolher.
import { useRef, useState } from "react";
import { classesCartao } from "./base/Cartao";
import { Icone } from "./base/Icone";
import { classesBotao } from "./estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "./estilos-campo";
import { MensagemAtencao, MensagemInfo } from "./MensagemErro";

type Props = { nomeDoArquivo: string; texto: string; prompt: string; origem: string };

export const ALERTA_DE_IA_EXTERNA =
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

  const cartao = `${classesCartao("padrao")} flex flex-col gap-3`;
  return (
    <div className="flex flex-col gap-4">
      <p role="note" className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base text-atencao-texto">
        <Icone nome="alerta" tamanho={22} className="mt-px" />
        <span>{ALERTA_DE_IA_EXTERNA}</span>
      </p>
      <p className="text-base text-tinta-suave">Origem do conteúdo: <strong>{origem}</strong>.</p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <section aria-labelledby="titulo-arquivo" className={cartao}>
          <h2 id="titulo-arquivo" className="text-xl">Arquivo de regras</h2>
          <p className="text-base text-tinta">Um arquivo JSON com as regras, para guardar ou enviar a uma IA que aceite arquivos.</p>
          <button type="button" onClick={baixar} className={`${classesBotao("secundario")} sm:w-fit sm:self-start sm:px-8`}>Baixar o arquivo de regras</button>
        </section>

        <section aria-labelledby="titulo-prompt" className={cartao}>
          <h2 id="titulo-prompt" className="text-xl">Texto pronto para a IA (prompt)</h2>
          <p className="text-base text-tinta">
            O texto explica o contexto, o formato e os tipos de regra, e já inclui o arquivo. Depois de colá-lo na IA, escreva o que você
            quer mudar no lugar de <strong>{">>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<"}</strong>.
          </p>
          <p className="text-sm text-tinta-suave">{ALERTA_DE_IA_EXTERNA}</p>
          <button type="button" onClick={copiar} className={`${classesBotao("primario")} sm:w-fit sm:self-start sm:px-8`}>Copiar o prompt</button>
          {copiado === "sim" && <MensagemInfo texto="Prompt copiado. Cole na IA e preencha o seu pedido no final." />}
          {copiado === "manual" && <MensagemAtencao texto="Não foi possível copiar automaticamente. O texto está selecionado: use o atalho de copiar do seu aparelho." />}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="prompt-texto" className={CLASSES_ROTULO}>Texto do prompt</label>
            <textarea id="prompt-texto" ref={caixa} readOnly value={prompt} rows={10} className={`${CLASSES_CAMPO} py-3 font-mono text-sm`} />
          </div>
        </section>
      </div>
    </div>
  );
}
