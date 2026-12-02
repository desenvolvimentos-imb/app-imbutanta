"use client";
// Formulário de UMA regra da versão em edição (006): campos do tipo (do catálogo), classificação (só se o
// tipo permitir as duas), ativar/desativar (travado nas essenciais, com o motivo) e observação. Os valores
// ficam em estado (para não se apagarem depois de um erro) e seguem para a ação em um campo JSON; o
// servidor revalida tudo pelo catálogo.
import Link from "next/link";
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { salvarRegra } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoRegra } from "@/lib/louvor/estado";
import { descreverRegra } from "@/lib/louvor/regras";
import type { ClassificacaoRegra, RegraDoConjunto } from "@/lib/louvor/tipos";
import { camposVisiveis, descritorOuNulo, normalizarParametros } from "@/lib/louvor/tipos-regra";
import { AvisoAfrouxar } from "./AvisoAfrouxar";
import { BotaoEnviar } from "./Botao";
import { CampoRegra } from "./CampoRegra";
import { classesBotao } from "./estilos-botao";
import { ListaErrosRegras } from "./ListaErrosRegras";

type Props = { ministerioId: string; regra: RegraDoConjunto; funcoes: string[] };

const NOME_DA_CLASSIFICACAO: Record<ClassificacaoRegra, string> = { obrigatoria: "Obrigatória", preferencia: "Preferência" };

export function FormularioRegra({ ministerioId, regra, funcoes }: Props) {
  const d = descritorOuNulo(regra);
  const [estado, acao] = useActionState<EstadoRegra, FormData>(salvarRegra, {});
  const [enviando, iniciarEnvio] = useTransition();
  const [classificacao, setClassificacao] = useState<ClassificacaoRegra>(regra.classificacao);
  const [ativa, setAtiva] = useState(regra.ativa);
  const [observacao, setObservacao] = useState(regra.observacao ?? "");
  const [valores, setValores] = useState<Record<string, unknown>>(() => (d ? normalizarParametros(d, regra.parametros, regra.classificacao) : {}));
  if (!d) return <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3">O tipo desta regra não é conhecido.</p>;

  const visiveis = camposVisiveis(d, classificacao);
  const parametrosVisiveis = Object.fromEntries(visiveis.map((c) => [c.nome, valores[c.nome] ?? c.padrao]));
  // Identifica os valores atuais: o aviso de consequência só vale enquanto nada mudar depois dele.
  const assinatura = JSON.stringify([classificacao, ativa, observacao, parametrosVisiveis]);
  const avisoVale = estado.confirmacao && estado.assinatura === assinatura;
  const errosPorCampo = new Map((estado.errosDeRegra ?? []).filter((e) => e.campo).map((e) => [e.campo!, e.mensagem]));
  const fixa = d.classificacoesPermitidas.length === 1;
  // Enquanto o líder digita (campo vazio, por exemplo), o texto pode não ter como ser montado: some até ficar válido.
  let textoAtual: string | null = null;
  try {
    textoAtual = descreverRegra({ codigo: regra.codigo, tipo: regra.tipo, classificacao, parametros: normalizarParametros(d, valores, classificacao) });
  } catch {
    textoAtual = null;
  }

  // O envio é feito à mão (em vez de `<form action>`): depois de uma ação, o React 19 limpa o formulário e
  // devolveria as caixas de seleção ao valor inicial, desfazendo o que o líder acabou de marcar.
  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget, (evento.nativeEvent as SubmitEvent).submitter);
    iniciarEnvio(() => acao(dados));
  };

  return (
    // `noValidate`: quem valida é o servidor, com mensagens em português apontando o campo (o navegador
    // bloquearia o envio com um aviso próprio).
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="codigo" value={regra.codigo} />
      <input type="hidden" name="revisao" value={regra.revisao} />
      <input type="hidden" name="classificacao" value={classificacao} />
      <input type="hidden" name="parametros" value={JSON.stringify(parametrosVisiveis)} />
      <input type="hidden" name="assinatura" value={assinatura} />
      {regra.essencial && <input type="hidden" name="ativa" value="on" />}

      {estado.erro && <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">{estado.erro}</p>}
      <ListaErrosRegras erros={estado.errosDeRegra ?? []} />

      {textoAtual && <p className="rounded-lg bg-slate-100 p-3 text-base"><span className="font-semibold">Como a regra fica: </span>{textoAtual}</p>}

      <section aria-labelledby="titulo-classificacao" className="flex flex-col gap-2">
        <h2 id="titulo-classificacao" className="text-lg font-semibold">Classificação</h2>
        {fixa ? (
          <p className="text-base">
            <strong>Sempre {d.classificacoesPermitidas[0] === "obrigatoria" ? "obrigatória" : "uma preferência"}.</strong>{" "}
            {d.classificacoesPermitidas[0] === "obrigatoria"
              ? "O gerador nunca descumpre esta regra, por isso a classificação não pode ser trocada."
              : "O gerador busca esta regra, mas ela pode ceder quando entra em conflito com outra; por isso não pode virar obrigatória."}
          </p>
        ) : (
          <>
            <label htmlFor="classificacao-escolha" className="text-base font-medium">Esta regra é</label>
            <select id="classificacao-escolha" value={classificacao} onChange={(e) => setClassificacao(e.target.value as ClassificacaoRegra)}
                    className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base">
              {d.classificacoesPermitidas.map((c) => <option key={c} value={c}>{NOME_DA_CLASSIFICACAO[c]}</option>)}
            </select>
            <p className="text-sm text-slate-700">
              Obrigatória: o limite nunca é ultrapassado. Preferência: o gerador busca o limite, mas pode ultrapassá-lo quando necessário, justificando no relatório.
            </p>
          </>
        )}
      </section>

      {visiveis.length > 0 && (
        <section aria-labelledby="titulo-ajustes" className="flex flex-col gap-4">
          <h2 id="titulo-ajustes" className="text-lg font-semibold">Ajustes</h2>
          {visiveis.map((c) => (
            <CampoRegra key={c.nome} campo={c} valor={valores[c.nome] ?? c.padrao} funcoes={funcoes} erro={errosPorCampo.get(c.rotulo)}
                        onChange={(v) => setValores((atual) => ({ ...atual, [c.nome]: v }))} />
          ))}
        </section>
      )}

      <section aria-labelledby="titulo-ativa" className="flex flex-col gap-2">
        <h2 id="titulo-ativa" className="text-lg font-semibold">Situação</h2>
        {regra.essencial ? (
          <p className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
            <strong>Regra essencial: não pode ser desativada.</strong> {d.essencial?.motivo}
          </p>
        ) : (
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" name="ativa" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} className="size-5" />
            Regra ativa (desmarque para desativar; a regra nunca é apagada)
          </label>
        )}
      </section>

      <section aria-labelledby="titulo-observacao" className="flex flex-col gap-2">
        <h2 id="titulo-observacao" className="text-lg font-semibold">Observação (opcional)</h2>
        <label htmlFor="observacao" className="text-base">Explique, se quiser, por que a regra existe. Não escreva nomes de pessoas.</label>
        <textarea id="observacao" name="observacao" rows={3} maxLength={500} value={observacao} onChange={(e) => setObservacao(e.target.value)}
                  aria-invalid={errosPorCampo.has("Observação") ? true : undefined}
                  className="rounded-lg border border-slate-500 bg-white p-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-blue-700" />
        {errosPorCampo.has("Observação") && <p className="text-sm font-medium text-red-800">{errosPorCampo.get("Observação")}</p>}
      </section>

      {avisoVale && <AvisoAfrouxar consequencia={estado.confirmacao!} />}

      <div className="flex flex-col gap-3">
        <BotaoEnviar disabled={enviando}>{enviando ? "Salvando..." : "Salvar regra"}</BotaoEnviar>
        <Link href={`/ministerios/${ministerioId}/louvor/regras`} className={classesBotao("secundario")}>Cancelar</Link>
      </div>
    </form>
  );
}
