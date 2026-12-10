"use client";
// Aptidões: em quais funções cada participante é apto, principal ou secundária (FR-004). Nesta
// funcionalidade as duas contam igual como "apto"; a diferença é só informação para o líder.
import { useActionState, useMemo } from "react";
import { FilaDeCartoes } from "@/components/padroes/FilaDeCartoes";
import { BotaoEnviar } from "@/components/Botao";
import { classesCartao } from "@/components/base/Cartao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { AptidaoDaPessoa, FuncaoMinisterio } from "@/lib/escalas/consultas";
import type { Participante } from "@/lib/ministerios/consultas";
import { salvarAptidoes } from "@/app/(app)/ministerios/[id]/funcoes/acoes";

type Props = {
  ministerioId: string;
  participantes: Participante[];
  /** Todas as funções, inclusive desativadas (uma desativada só aparece para quem já a tinha). */
  funcoes: FuncaoMinisterio[];
  aptidoes: AptidaoDaPessoa[];
};

function FormularioDaPessoa({ ministerioId, pessoa, funcoes, aptidoes }: {
  ministerioId: string; pessoa: Participante; funcoes: FuncaoMinisterio[]; aptidoes: AptidaoDaPessoa[];
}) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarAptidoes, {});
  const tipoDe = (funcaoId: string) => aptidoes.find((a) => a.funcao_id === funcaoId)?.tipo ?? "";
  // Função desativada só é mostrada se a pessoa já a tinha (não dá para adicionar nova).
  const visiveis = funcoes.filter((f) => f.ativa || tipoDe(f.id) !== "");

  return (
    <li className={`${classesCartao("padrao")} p-3!`}>
      {/* Uma linha por pessoa; o formulário abre sob demanda (022), então a lista não vira uma pilha de formulários. */}
      <details>
      <summary className="min-h-12 cursor-pointer rounded-controle px-1 text-base font-bold leading-12 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
        {pessoa.nome}
        <span className="sr-only">: aptidões</span>
      </summary>
      <form action={acao} className="mt-3 flex flex-col gap-3">
        <MensagemErro texto={estado.erro} />
        <MensagemInfo texto={estado.info} />
        <input type="hidden" name="ministerio" value={ministerioId} />
        <input type="hidden" name="pessoa" value={pessoa.perfil_id} />
        {visiveis.length === 0 ? (
          <p className="text-base text-tinta-suave">Crie funções acima para cadastrar aptidões.</p>
        ) : (
          visiveis.map((f) => {
            const id = `apto-${pessoa.perfil_id}-${f.id}`;
            return (
              <div key={f.id} className="flex flex-col gap-1.5">
                <label htmlFor={id} className={CLASSES_ROTULO}>
                  {f.nome}
                  {!f.ativa && <span className="font-normal text-tinta-suave"> (desativada)</span>}
                </label>
                <select id={id} name={`apto-${f.id}`} defaultValue={tipoDe(f.id)}
                        className={CLASSES_CAMPO}>
                  <option value="">Não é apto</option>
                  <option value="principal">Apto, função principal</option>
                  <option value="secundaria">Apto, função secundária</option>
                </select>
              </div>
            );
          })
        )}
        {visiveis.length > 0 && (
          <BotaoEnviar variante="secundario" aria-label={`Salvar aptidões de ${pessoa.nome}`}>Salvar aptidões</BotaoEnviar>
        )}
      </form>
      </details>
    </li>
  );
}

export function EditorAptidoes({ ministerioId, participantes, funcoes, aptidoes }: Props) {
  // Lista própria da fila (id + nome para a busca); estável enquanto os participantes não mudarem.
  const itens = useMemo(() => participantes.map((p) => ({ ...p, id: p.perfil_id })), [participantes]);
  if (participantes.length === 0) {
    return <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Ninguém participa deste ministério ainda.</p>;
  }
  return (
    <FilaDeCartoes
      itens={itens}
      rotulo="Participantes e aptidões"
      rotuloMais="Mostrar mais participantes"
      rotuloDaBusca="Buscar participante por nome"
      className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start"
      renderizar={(p) => (
        <FormularioDaPessoa key={p.perfil_id} ministerioId={ministerioId} pessoa={p} funcoes={funcoes}
                            aptidoes={aptidoes.filter((a) => a.perfil_id === p.perfil_id)} />
      )}
    />
  );
}
