"use client";
// O participante marca, por data, "Disponível", "Indisponível" ou "Sem resposta" (RF-016) e pode
// deixar uma observação de até 300 caracteres (RF-018). Salva respostas parciais; consulta fechada
// aparece só para leitura. Cada data é um grupo de botões de opção (teclado e leitor de tela).
import { useActionState, useState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { classesCartao } from "@/components/base/Cartao";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { OpcoesDeDisponibilidade } from "@/components/OpcoesDeDisponibilidade";
import { AcoesDoFormulario } from "@/components/padroes/FormularioEmSecoes";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { ConsultaParaResponder } from "@/lib/disponibilidade/consultas";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { MAX_OBSERVACAO } from "@/lib/disponibilidade/validacao";

type Props = {
  consulta: ConsultaParaResponder;
  acao: (anterior: EstadoForm, formData: FormData) => Promise<EstadoForm>;
};

export function FormularioResposta({ consulta, acao }: Props) {
  const [estado, executar] = useActionState<EstadoForm, FormData>(acao, {});
  const [observacao, setObservacao] = useState(consulta.observacao);
  const somenteLeitura = !consulta.pode_responder;
  // Recria o formulário quando o servidor devolve novos valores: o React limpa os campos depois de
  // cada ação, e assim as opções refletem o que ficou salvo.
  const chave = JSON.stringify([consulta.datas.map((d) => d.resposta), consulta.observacao]);

  return (
    <form action={executar} className="flex flex-col gap-4" key={chave}>
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="consulta" value={consulta.id} />

      {consulta.datas.map((d) => {
        const bloqueada = somenteLeitura || d.passada;
        const atual = d.resposta ?? "";
        return (
          <fieldset key={d.id} disabled={bloqueada} className={`${classesCartao("padrao")} min-w-0`}>
            <legend className="mb-3 p-0 text-base font-extrabold text-tinta">
              {formatarDataConsulta(d.data)}
              {d.rotulo && <span className="font-normal text-tinta-suave"> · {d.rotulo}</span>}
            </legend>
            {!bloqueada && <input type="hidden" name="datas_ids" value={d.id} />}
            {d.passada && <p className="mb-3 text-base text-tinta-suave">Esta data já passou.</p>}
            <OpcoesDeDisponibilidade nome={`resp_${d.id}`} atual={atual} />
          </fieldset>
        );
      })}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="observacao" className={CLASSES_ROTULO}>Observação para o líder (opcional)</label>
        <textarea id="observacao" name="observacao" rows={3} maxLength={MAX_OBSERVACAO} value={observacao}
                  onChange={(e) => setObservacao(e.target.value)} disabled={somenteLeitura}
                  aria-describedby="observacao-contador"
                  className={`${CLASSES_CAMPO} py-3`} />
        <p id="observacao-contador" className={CLASSES_DICA}>
          {observacao.length} de {MAX_OBSERVACAO} caracteres. Só o líder e os administradores veem.
        </p>
        {estado.erros?.observacao && <p className={CLASSES_ERRO}>{estado.erros.observacao}</p>}
      </div>

      {/* O texto visível é o próprio nome acessível, "Salvar respostas" (RF-042 e WCAG 2.5.3). */}
      {!somenteLeitura && (
        <AcoesDoFormulario>
          <BotaoEnviar tamanho="formulario">Salvar respostas</BotaoEnviar>
        </AcoesDoFormulario>
      )}
    </form>
  );
}
