"use client";
// Exclusão da própria conta, com confirmação explícita (RF-030). Fica recolhida dentro de
// um <details> para não ser acionada sem querer; desistir é só fechar.
import { useActionState } from "react";
import { excluirMinhaConta } from "@/app/actions/excluir-conta";
import { cancelarAssinaturaSemFalhar } from "@/lib/notificacoes/aparelho-cliente";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { BotaoEnviar } from "./Botao";
import { MensagemErro } from "./MensagemErro";

export function ExcluirConta() {
  const [estado, acao] = useActionState<EstadoForm, FormData>(excluirMinhaConta, {});

  return (
    <details className="rounded-cartao border border-erro bg-superficie p-4" open={Boolean(estado.erro)}>
      <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-erro-texto">
        Excluir minha conta
      </summary>
      <form action={acao} noValidate className="mt-3 flex flex-col gap-4" onSubmit={() => cancelarAssinaturaSemFalhar()}>
        <p>
          Isto apaga a sua conta e os seus dados pessoais (nome, email, sexo e telefone) do app, junto com os seus
          vínculos e pedidos de ministério, as suas notificações, as preferências de notificações e os aparelhos ativados.{" "}
          <strong>Não dá para desfazer.</strong> Se quiser voltar depois, será preciso criar uma
          nova conta e aguardar aprovação.
        </p>
        <MensagemErro texto={estado.erro} />
        <div className="flex flex-col gap-1">
          <label htmlFor="confirmacao" className="text-base font-medium">
            Digite EXCLUIR para confirmar
          </label>
          <input
            id="confirmacao"
            name="confirmacao"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            className="min-h-13 rounded-controle border-2 border-borda-controle bg-superficie px-3.5 text-base focus:outline-3 focus:outline-offset-2 focus:outline-marca"
          />
        </div>
        <BotaoEnviar variante="perigo" tamanho="formulario">Excluir definitivamente</BotaoEnviar>
        <p className="text-sm text-tinta-suave">Para desistir, é só fechar esta seção.</p>
      </form>
    </details>
  );
}
