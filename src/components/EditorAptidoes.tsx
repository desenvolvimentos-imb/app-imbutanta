"use client";
// Aptidões (formulário de UMA pessoa, usado no painel da Equipe, 027): em quais funções cada participante é apto, principal ou secundária (FR-004). Onde o
// app gera as escalas (Louvor), quem tem a função como principal entra primeiro e a secundária cobre as faltas (036).
import { useActionState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { AptidaoDaPessoa, FuncaoMinisterio } from "@/lib/escalas/consultas";
import type { Participante } from "@/lib/ministerios/consultas";
import { salvarAptidoes } from "@/app/(app)/ministerios/[id]/funcoes/acoes";

/** O formulário de aptidões de UMA pessoa (um seletor por função). Usado pelo painel da pessoa na Equipe (027). */
export function FormularioDeAptidoes({ ministerioId, pessoa, funcoes, aptidoes, temGeracao = false }: {
  ministerioId: string; pessoa: Pick<Participante, "perfil_id" | "nome">; funcoes: FuncaoMinisterio[]; aptidoes: AptidaoDaPessoa[];
  /** Ministério com geração de escalas: explica o que muda entre principal e secundária. */
  temGeracao?: boolean;
}) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(salvarAptidoes, {});
  const tipoDe = (funcaoId: string) => aptidoes.find((a) => a.funcao_id === funcaoId)?.tipo ?? "";
  // Função desativada só é mostrada se a pessoa já a tinha (não dá para adicionar nova).
  const visiveis = funcoes.filter((f) => f.ativa || tipoDe(f.id) !== "");

  return (
    <form action={acao} className="flex flex-col gap-3">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="ministerio" value={ministerioId} />
      <input type="hidden" name="pessoa" value={pessoa.perfil_id} />
      {temGeracao && visiveis.length > 0 && (
        <p className="text-base text-tinta-suave">Ao gerar as escalas, quem tem a função como principal entra primeiro. A secundária só entra quando falta alguém.</p>
      )}
      {visiveis.length === 0 ? (
        <p className="text-base text-tinta-suave">Crie funções na Equipe para cadastrar aptidões.</p>
      ) : (
        visiveis.map((f) => {
          const id = `apto-${pessoa.perfil_id}-${f.id}`;
          return (
            <div key={f.id} className="flex flex-col gap-1.5">
              <label htmlFor={id} className={CLASSES_ROTULO}>
                {f.nome}
                {!f.ativa && <span className="font-normal text-tinta-suave"> (desativada)</span>}
              </label>
              <select id={id} name={`apto-${f.id}`} defaultValue={tipoDe(f.id)} className={CLASSES_CAMPO}>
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
  );
}
