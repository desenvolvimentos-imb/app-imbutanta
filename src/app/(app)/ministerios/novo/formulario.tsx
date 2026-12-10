"use client";
import { useActionState } from "react";
import Link from "next/link";
import { BotaoEnviar } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { Icone } from "@/components/base/Icone";
import { MensagemErro } from "@/components/MensagemErro";
import { AcoesDoFormulario } from "@/components/padroes/FormularioEmSecoes";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { PessoaAprovada } from "@/lib/ministerios/consultas";
import { criarMinisterio } from "./actions";

export function FormularioNovoMinisterio({ pessoas }: { pessoas: PessoaAprovada[] }) {
  const [estado, acao] = useActionState<EstadoForm, FormData>(criarMinisterio, {});
  const erroLider = estado.erros?.lider;

  return (
    <form action={acao} noValidate className="flex flex-col gap-4">
      <MensagemErro texto={estado.erro} />
      <Campo nome="nome" rotulo="Nome do ministério" erro={estado.erros?.nome} defaultValue={estado.valores?.nome} maxLength={60} />
      <Campo
        nome="descricao"
        rotulo="Descrição curta"
        obrigatorio={false}
        dica="Opcional, até 200 caracteres."
        erro={estado.erros?.descricao}
        defaultValue={estado.valores?.descricao}
        maxLength={200}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="lider" className={CLASSES_ROTULO}>
          Líder inicial
        </label>
        <select
          id="lider"
          name="lider"
          defaultValue={estado.valores?.lider ?? ""}
          aria-invalid={erroLider ? true : undefined}
          aria-describedby={erroLider ? "lider-erro" : "lider-dica"}
          className={CLASSES_CAMPO}
        >
          <option value="">Escolha uma pessoa</option>
          {pessoas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
        <p id="lider-dica" className={CLASSES_DICA}>
          Todo ministério precisa de pelo menos um líder desde o início.
        </p>
        {erroLider && (
          <p id="lider-erro" className={CLASSES_ERRO}>
            <Icone nome="alerta" className="size-[18px]" />
            {erroLider}
          </p>
        )}
      </div>
      <AcoesDoFormulario>
        <BotaoEnviar tamanho="formulario">Criar ministério</BotaoEnviar>
        <Link href="/ministerios" className={classesBotao("secundario", "formulario")}>
          Cancelar
        </Link>
      </AcoesDoFormulario>
    </form>
  );
}
