"use client";
// Importar o arquivo de regras devolvido pela IA (006, RF-033 a RF-037): cola o texto ou escolhe um arquivo (lido
// NO NAVEGADOR e colocado na caixa; o servidor recebe só texto, nada é guardado). Valida, mostra os problemas
// por regra e campo, ou as diferenças em texto, e só importa depois de "Confirmar importação". O envio é feito
// à mão: o React 19 limpa o formulário depois de uma ação e apagaria o texto colado.
import { useActionState, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { importarRegras } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoImportar } from "@/lib/louvor/estado";
import { Icone } from "@/components/base/Icone";
import { AcoesDoFormulario, SecaoDeFormulario } from "@/components/padroes/FormularioEmSecoes";
import { BotaoEnviar } from "./Botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "./estilos-campo";
import { ListaDiferencas } from "./ListaDiferencas";
import { ListaErrosRegras } from "./ListaErrosRegras";
import { MensagemErro } from "./MensagemErro";

export function ImportarRegras({ ministerioId, textoInicial = "" }: { ministerioId: string; textoInicial?: string }) {
  const [estado, acao] = useActionState<EstadoImportar, FormData>(importarRegras, {});
  const [trabalhando, iniciar] = useTransition();
  const [texto, setTexto] = useState(textoInicial);
  const [erroDoArquivo, setErroDoArquivo] = useState("");

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    iniciar(() => acao(new FormData(evento.currentTarget, (evento.nativeEvent as SubmitEvent).submitter)));
  };

  async function lerArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    if (arquivo.size > 100 * 1024) { setErroDoArquivo("O arquivo é grande demais (máximo 100 KB)."); return; }
    setErroDoArquivo("");
    setTexto(await arquivo.text()); // só no navegador: o arquivo não é enviado nem guardado
  }

  // O navegador troca as quebras de linha de uma caixa de texto por CRLF ao enviar o formulário: compara sem essa diferença.
  const resultadoVale = estado.texto !== undefined && estado.texto.replace(/\r\n/g, "\n") === texto.replace(/\r\n/g, "\n");
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <SecaoDeFormulario>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="texto" className={CLASSES_ROTULO}>Cole aqui o arquivo de regras devolvido pela IA</label>
          <textarea id="texto" name="texto" rows={10} value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false}
                    className={`${CLASSES_CAMPO} py-3 font-mono text-sm`} />
          {textoInicial !== "" && (
            <p className="text-sm text-tinta">
              A caixa já traz as regras da versão em edição, em JSON. Altere o texto, clique em <strong>Validar</strong> e, se estiver tudo certo,
              em <strong>Confirmar importação</strong>. Se preferir outro arquivo, apague e cole o novo.
            </p>
          )}
          <p className={CLASSES_DICA}>Pode colar o texto inteiro da resposta da IA se ele vier dentro de um bloco de código. Máximo de 100 KB.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="arquivo" className={CLASSES_ROTULO}>Ou escolha um arquivo</label>
          <input id="arquivo" type="file" accept=".json,application/json,text/plain" onChange={lerArquivo}
                 className={`${CLASSES_CAMPO} py-2 text-base file:mr-3 file:min-h-9 file:rounded-controle file:border-0 file:bg-marca-clara file:px-3 file:font-bold file:text-marca`} />
          <p className={CLASSES_DICA}>O arquivo é lido no seu aparelho e colocado na caixa acima; nada é guardado.</p>
          {erroDoArquivo && <p role="alert" className={CLASSES_ERRO}><Icone nome="alerta" className="size-[18px]" />{erroDoArquivo}</p>}
        </div>
      </SecaoDeFormulario>

      <MensagemErro texto={estado.erro} />
      {resultadoVale && <ListaErrosRegras erros={estado.erros ?? []} titulo="O arquivo tem problemas e não foi importado:" />}

      {resultadoVale && estado.diferencas && (
        <section aria-labelledby="titulo-diferencas" className="flex flex-col gap-3 rounded-cartao border-2 border-marca bg-marca-clara p-4">
          <h2 id="titulo-diferencas" className="text-xl">Diferenças</h2>
          <p className="text-base text-tinta">
            O arquivo é válido. Comparado com {estado.origemDaComparacao === "edicao" ? "a versão em edição" : "a versão vigente"}, ele muda:
          </p>
          <ListaDiferencas diferencas={estado.diferencas} vazio="Sem diferenças: o arquivo é igual às regras atuais." />
          {estado.substituiEdicao && (
            <p role="alert" className="flex items-start gap-2.5 rounded-controle border-2 border-erro bg-erro-fundo p-3 text-base text-erro-texto">
              <Icone nome="alerta" tamanho={22} className="mt-px" />
              <span>A versão em edição, que já tem alterações suas, será substituída pelo conteúdo do arquivo. A versão vigente não muda.</span>
            </p>
          )}
          <BotaoEnviar variante="primario" name="confirmar" value="1" disabled={trabalhando} className="sm:w-fit sm:self-start sm:px-8">Confirmar importação</BotaoEnviar>
          <p className="text-sm text-tinta-suave">A importação só altera a versão em edição. Depois, teste e publique como de costume.</p>
        </section>
      )}

      <AcoesDoFormulario>
        <BotaoEnviar tamanho="formulario" variante={resultadoVale && estado.diferencas ? "secundario" : "primario"} disabled={trabalhando || texto.trim() === ""}>
          {trabalhando ? "Validando..." : "Validar"}
        </BotaoEnviar>
      </AcoesDoFormulario>
    </form>
  );
}
