"use client";
// Importar o arquivo de regras devolvido pela IA (006, RF-033 a RF-037): cola o texto ou escolhe um arquivo (lido
// NO NAVEGADOR e colocado na caixa; o servidor recebe só texto, nada é guardado). Valida, mostra os problemas
// por regra e campo, ou as diferenças em texto, e só importa depois de "Confirmar importação". O envio é feito
// à mão: o React 19 limpa o formulário depois de uma ação e apagaria o texto colado.
import { useActionState, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { importarRegras } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoImportar } from "@/lib/louvor/estado";
import { BotaoEnviar } from "./Botao";
import { ListaDiferencas } from "./ListaDiferencas";
import { ListaErrosRegras } from "./ListaErrosRegras";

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
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <div className="flex flex-col gap-1">
        <label htmlFor="texto" className="text-base font-medium">Cole aqui o arquivo de regras devolvido pela IA</label>
        <textarea id="texto" name="texto" rows={10} value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false}
                  className="rounded-lg border border-slate-500 bg-white p-3 font-mono text-sm focus:outline-3 focus:outline-offset-2 focus:outline-blue-700" />
        {textoInicial !== "" && (
          <p className="text-sm text-slate-900">
            A caixa já traz as regras da versão em edição, em JSON. Altere o texto, clique em <strong>Validar</strong> e, se estiver tudo certo,
            em <strong>Confirmar importação</strong>. Se preferir outro arquivo, apague e cole o novo.
          </p>
        )}
        <p className="text-sm text-slate-700">Pode colar o texto inteiro da resposta da IA se ele vier dentro de um bloco de código. Máximo de 100 KB.</p>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="arquivo" className="text-base font-medium">Ou escolha um arquivo</label>
        <input id="arquivo" type="file" accept=".json,application/json,text/plain" onChange={lerArquivo}
               className="min-h-12 rounded-lg border border-slate-500 bg-white p-2 text-base" />
        <p className="text-sm text-slate-700">O arquivo é lido no seu aparelho e colocado na caixa acima; nada é guardado.</p>
        {erroDoArquivo && <p role="alert" className="text-sm font-medium text-red-800">{erroDoArquivo}</p>}
      </div>

      {estado.erro && <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">{estado.erro}</p>}
      {resultadoVale && <ListaErrosRegras erros={estado.erros ?? []} titulo="O arquivo tem problemas e não foi importado:" />}

      <BotaoEnviar variante={resultadoVale && estado.diferencas ? "secundario" : "primario"} disabled={trabalhando || texto.trim() === ""}>
        {trabalhando ? "Validando..." : "Validar"}
      </BotaoEnviar>

      {resultadoVale && estado.diferencas && (
        <section aria-labelledby="titulo-diferencas" className="flex flex-col gap-3 rounded-lg border border-blue-900 bg-blue-50 p-3">
          <h2 id="titulo-diferencas" className="text-xl font-semibold">Diferenças</h2>
          <p className="text-base">
            O arquivo é válido. Comparado com {estado.origemDaComparacao === "edicao" ? "a versão em edição" : "a versão vigente"}, ele muda:
          </p>
          <ListaDiferencas diferencas={estado.diferencas} vazio="Sem diferenças: o arquivo é igual às regras atuais." />
          {estado.substituiEdicao && (
            <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-950">
              <span aria-hidden="true">⚠ </span>A versão em edição, que já tem alterações suas, será substituída pelo conteúdo do arquivo. A versão vigente não muda.
            </p>
          )}
          <BotaoEnviar variante="primario" name="confirmar" value="1" disabled={trabalhando}>Confirmar importação</BotaoEnviar>
          <p className="text-sm text-slate-700">A importação só altera a versão em edição. Depois, teste e publique como de costume.</p>
        </section>
      )}
    </form>
  );
}
