"use client";
// Formulário de uma regra NOVA (006, História 2): os campos do tipo escolhido, do catálogo, e a classificação
// (quando o tipo permite as duas). O código da regra é gerado pelo banco; o líder não o digita. O envio é feito
// à mão (o React 19 limpa o formulário depois de uma ação e apagaria o que foi digitado).
import Link from "next/link";
import { useActionState, useState, useTransition, type FormEvent } from "react";
import { criarRegra } from "@/app/(app)/ministerios/[id]/louvor/regras/acoes";
import type { EstadoRegra } from "@/lib/louvor/estado";
import type { ClassificacaoRegra } from "@/lib/louvor/tipos";
import { CATALOGO, camposVisiveis, type ChaveDeRegra } from "@/lib/louvor/tipos-regra";
import { BotaoEnviar } from "./Botao";
import { CampoRegra } from "./CampoRegra";
import { classesBotao } from "./estilos-botao";
import { ListaErrosRegras } from "./ListaErrosRegras";

type Props = { ministerioId: string; chave: ChaveDeRegra; funcoes: string[]; funcaoInicial: string };

export function FormularioRegraNova({ ministerioId, chave, funcoes, funcaoInicial }: Props) {
  const d = CATALOGO.find((x) => x.chave === chave)!;
  const [estado, acao] = useActionState<EstadoRegra, FormData>(criarRegra, {});
  const [criando, iniciar] = useTransition();
  const [classificacao, setClassificacao] = useState<ClassificacaoRegra>(d.classificacoesPermitidas[0]);
  const [observacao, setObservacao] = useState("");
  const [valores, setValores] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(d.campos.map((c) => [c.nome, c.tipo === "funcao" ? funcaoInicial : c.padrao])));

  const visiveis = camposVisiveis(d, classificacao);
  const parametros = Object.fromEntries(visiveis.map((c) => [c.nome, valores[c.nome] ?? c.padrao]));
  const errosPorCampo = new Map((estado.errosDeRegra ?? []).filter((e) => e.campo).map((e) => [e.campo!, e.mensagem]));
  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    iniciar(() => acao(new FormData(evento.currentTarget)));
  };

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="chave" value={chave} />
      <input type="hidden" name="classificacao" value={classificacao} />
      <input type="hidden" name="parametros" value={JSON.stringify(parametros)} />
      {estado.erro && <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">{estado.erro}</p>}
      <ListaErrosRegras erros={estado.errosDeRegra ?? []} />

      <p className="rounded-lg bg-slate-100 p-3 text-base">{d.explicacao}</p>

      {d.classificacoesPermitidas.length > 1 && (
        <section aria-labelledby="titulo-classificacao" className="flex flex-col gap-2">
          <h2 id="titulo-classificacao" className="text-lg font-semibold">Classificação</h2>
          <label htmlFor="classificacao-escolha" className="text-base font-medium">Esta regra é</label>
          <select id="classificacao-escolha" value={classificacao} onChange={(e) => setClassificacao(e.target.value as ClassificacaoRegra)}
                  className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base">
            <option value="obrigatoria">Obrigatória</option>
            <option value="preferencia">Preferência</option>
          </select>
          <p className="text-sm text-slate-700">Obrigatória: o limite nunca é ultrapassado. Preferência: o gerador busca o limite, mas pode ultrapassá-lo quando necessário, justificando no relatório.</p>
        </section>
      )}

      <section aria-labelledby="titulo-ajustes" className="flex flex-col gap-4">
        <h2 id="titulo-ajustes" className="text-lg font-semibold">Ajustes</h2>
        {visiveis.map((c) => (
          <CampoRegra key={c.nome} campo={c} valor={valores[c.nome] ?? c.padrao} funcoes={funcoes} erro={errosPorCampo.get(c.rotulo)}
                      onChange={(v) => setValores((atual) => ({ ...atual, [c.nome]: v }))} />
        ))}
      </section>

      <section aria-labelledby="titulo-observacao" className="flex flex-col gap-2">
        <h2 id="titulo-observacao" className="text-lg font-semibold">Observação (opcional)</h2>
        <label htmlFor="observacao" className="text-base">Explique, se quiser, por que a regra existe. Não escreva nomes de pessoas.</label>
        <textarea id="observacao" name="observacao" rows={3} maxLength={500} value={observacao} onChange={(e) => setObservacao(e.target.value)}
                  className="rounded-lg border border-slate-500 bg-white p-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-blue-700" />
      </section>

      <div className="flex flex-col gap-3">
        <BotaoEnviar disabled={criando}>{criando ? "Criando..." : "Criar regra"}</BotaoEnviar>
        <Link href={`/ministerios/${ministerioId}/louvor/regras`} className={classesBotao("secundario")}>Cancelar</Link>
      </div>
    </form>
  );
}
