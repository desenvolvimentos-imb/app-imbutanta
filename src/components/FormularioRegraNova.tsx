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
import { AcoesDoFormulario, SecaoDeFormulario } from "@/components/padroes/FormularioEmSecoes";
import { BotaoEnviar } from "./Botao";
import { CampoRegra } from "./CampoRegra";
import { classesBotao } from "./estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "./estilos-campo";
import { ListaErrosRegras } from "./ListaErrosRegras";
import { MensagemErro } from "./MensagemErro";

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
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="chave" value={chave} />
      <input type="hidden" name="classificacao" value={classificacao} />
      <input type="hidden" name="parametros" value={JSON.stringify(parametros)} />
      <MensagemErro texto={estado.erro} />
      <ListaErrosRegras erros={estado.errosDeRegra ?? []} />

      <p className="rounded-cartao bg-marca-clara p-4 text-base text-tinta">{d.explicacao}</p>

      {d.classificacoesPermitidas.length > 1 && (
        <SecaoDeFormulario titulo="Classificação">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="classificacao-escolha" className={CLASSES_ROTULO}>Esta regra é</label>
            <select id="classificacao-escolha" value={classificacao} onChange={(e) => setClassificacao(e.target.value as ClassificacaoRegra)}
                    className={CLASSES_CAMPO}>
              <option value="obrigatoria">Obrigatória</option>
              <option value="preferencia">Preferência</option>
            </select>
          </div>
          <p className={CLASSES_DICA}>Obrigatória: o limite nunca é ultrapassado. Preferência: o gerador busca o limite, mas pode ultrapassá-lo quando necessário, justificando no relatório.</p>
        </SecaoDeFormulario>
      )}

      <SecaoDeFormulario titulo="Ajustes">
        {visiveis.map((c) => (
          <CampoRegra key={c.nome} campo={c} valor={valores[c.nome] ?? c.padrao} funcoes={funcoes} erro={errosPorCampo.get(c.rotulo)}
                      onChange={(v) => setValores((atual) => ({ ...atual, [c.nome]: v }))} />
        ))}
      </SecaoDeFormulario>

      <SecaoDeFormulario titulo="Observação (opcional)">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="observacao" className={CLASSES_ROTULO}>Explique, se quiser, por que a regra existe. Não escreva nomes de pessoas.</label>
          <textarea id="observacao" name="observacao" rows={3} maxLength={500} value={observacao} onChange={(e) => setObservacao(e.target.value)}
                    className={`${CLASSES_CAMPO} py-3`} />
        </div>
      </SecaoDeFormulario>

      <AcoesDoFormulario>
        <BotaoEnviar tamanho="formulario" disabled={criando}>{criando ? "Criando..." : "Criar regra"}</BotaoEnviar>
        <Link href={`/ministerios/${ministerioId}/louvor/regras`} className={classesBotao("secundario", "formulario")}>Cancelar</Link>
      </AcoesDoFormulario>
    </form>
  );
}
