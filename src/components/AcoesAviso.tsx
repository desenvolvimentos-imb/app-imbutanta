"use client";
// Ações de um aviso NA GESTÃO, conforme a situação efetiva (RF-018, RF-019, RF-020):
//   rascunho:  editar, visualizar, publicar, excluir
//   publicado: editar, visualizar, arquivar, excluir
//   arquivado: editar, visualizar, voltar a publicar, excluir
// Excluir é definitivo e pede confirmação (e, em publicado, sugere arquivar em vez de excluir).
// Voltar a publicar com a validade vencida pede uma NOVA validade ou "Remover a validade".
// Em ministério desativado "Publicar" some e a tela explica por quê (RF-019).
import Link from "next/link";
import { useActionState, useState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { AlertaLimiteFixados } from "@/components/AlertaLimiteFixados";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { EstadoAviso } from "@/lib/avisos/estado";
import {
  arquivarAviso,
  excluirAviso,
  publicarAviso,
} from "@/app/(app)/avisos/gerenciar/acoes";

type Props = {
  id: string;
  titulo: string;
  situacao: "rascunho" | "publicado" | "arquivado";
  /** Validade já vencida (a data em São Paulo é conferida no banco; aqui só decide o que mostrar). */
  validadeVencida: boolean;
  ministerioAtivo: boolean;
  /** Na página de edição o botão "Editar" não se repete. */
  semEditar?: boolean;
  /** Na página de edição o rascunho já tem o botão "Publicar" do formulário. */
  semPublicar?: boolean;
  /** Numa lista com vários itens, "Publicar" não é o botão cheio: o da tela é "Novo aviso". */
  naLista?: boolean;
};

function Excluir({ id, titulo, situacao }: Pick<Props, "id" | "titulo" | "situacao">) {
  const [confirmando, setConfirmando] = useState(false);
  const [estadoExcluir, excluir] = useActionState<EstadoForm, FormData>(excluirAviso, {});
  const [estadoArquivar, arquivar] = useActionState<EstadoForm, FormData>(arquivarAviso, {});

  if (!confirmando) {
    return (
      <div className="flex flex-col gap-2">
        <MensagemErro texto={estadoExcluir.erro} />
        <button type="button" onClick={() => setConfirmando(true)} aria-label={`Excluir ${titulo}`} className={`${classesBotao("link")} font-bold text-erro! hover:bg-erro-fundo!`}>
          Excluir
        </button>
      </div>
    );
  }

  return (
    <div role="group" aria-label={`Confirmar exclusão de ${titulo}`} className="flex basis-full flex-col gap-3 rounded-cartao border-2 border-erro bg-erro-fundo p-4">
      <p className="text-base text-erro-texto">Excluir é definitivo e apaga também a imagem. Não dá para desfazer.</p>
      <MensagemErro texto={estadoArquivar.erro} />
      {situacao === "publicado" && (
        <form action={arquivar} className="flex flex-col gap-2">
          <p className="text-base text-erro-texto">Se você só quer tirar o aviso da lista, arquive: ele continua consultável.</p>
          <input type="hidden" name="id" value={id} />
          <BotaoEnviar variante="secundario" aria-label={`Arquivar em vez de excluir ${titulo}`}>
            Arquivar em vez de excluir
          </BotaoEnviar>
        </form>
      )}
      <form action={excluir} className="flex flex-col gap-2">
        <input type="hidden" name="id" value={id} />
        <BotaoEnviar variante="perigo" aria-label={`Confirmar exclusão definitiva de ${titulo}`}>
          Confirmar exclusão definitiva
        </BotaoEnviar>
      </form>
      <button type="button" onClick={() => setConfirmando(false)} className={classesBotao("secundario")}>
        Cancelar
      </button>
    </div>
  );
}

function Publicar({ id, titulo, volta, vencida, naLista }: { id: string; titulo: string; volta: boolean; vencida: boolean; naLista: boolean }) {
  const [estado, publicar] = useActionState<EstadoAviso, FormData>(publicarAviso, {});
  const rotulo = volta ? "Voltar a publicar" : "Publicar";
  return (
    <form action={publicar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.fixados ? undefined : estado.erro} />
      {estado.fixados && <AlertaLimiteFixados fixados={estado.fixados} />}
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="id" value={id} />
      {vencida && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`nova-validade-${id}`} className={CLASSES_ROTULO}>
            A validade já passou. Informe uma nova validade ou remova a validade.
          </label>
          <input
            id={`nova-validade-${id}`}
            name="nova_validade"
            type="date"
            aria-invalid={estado.erros?.nova_validade ? true : undefined}
            className={CLASSES_CAMPO}
          />
          {estado.erros?.nova_validade && <p className={CLASSES_ERRO}>{estado.erros.nova_validade}</p>}
        </div>
      )}
      <BotaoEnviar variante={naLista ? "secundario" : "primario"} aria-label={`${vencida ? `${rotulo} com esta validade` : rotulo}: ${titulo}`}>
        {vencida ? `${rotulo} com esta validade` : rotulo}</BotaoEnviar>
      {vencida && (
        <BotaoEnviar variante="secundario" name="remover_validade" value="1" formNoValidate aria-label={`Remover a validade e ${volta ? "voltar a publicar" : "publicar"}: ${titulo}`}>
          Remover a validade e {volta ? "voltar a publicar" : "publicar"}
        </BotaoEnviar>
      )}
    </form>
  );
}

function Arquivar({ id, titulo }: { id: string; titulo: string }) {
  const [estado, arquivar] = useActionState<EstadoForm, FormData>(arquivarAviso, {});
  return (
    <form action={arquivar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="id" value={id} />
      <BotaoEnviar variante="link" className="font-bold" aria-label={`Arquivar ${titulo}`}>
        Arquivar
      </BotaoEnviar>
    </form>
  );
}

export function AcoesAviso({ id, titulo, situacao, validadeVencida, ministerioAtivo, semEditar = false, semPublicar = false, naLista = false }: Props) {
  const podePublicar = !semPublicar && ministerioAtivo && (situacao === "rascunho" || situacao === "arquivado");
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3 [&>*]:flex-1">
        {!semEditar && (
          <Link href={`/avisos/gerenciar/${id}`} aria-label={`Editar ${titulo}`} className={classesBotao("secundario")}>
            Editar
          </Link>
        )}
        <Link href={`/avisos/gerenciar/${id}/visualizar`} aria-label={`Visualizar ${titulo}`} className={classesBotao("secundario")}>
          Visualizar
        </Link>
      </div>
      {podePublicar && (
        <Publicar id={id} titulo={titulo} volta={situacao === "arquivado"} vencida={situacao === "arquivado" && validadeVencida} naLista={naLista} />
      )}
      {!ministerioAtivo && situacao !== "publicado" && (
        <p className="rounded-controle border border-borda bg-superficie p-3 text-base text-tinta-suave">
          Este ministério está desativado, por isso o aviso não pode ser publicado. Reative o ministério para publicar de novo.
        </p>
      )}
      {/* O que se usa pouco fica em uma fileira de links; a confirmação da exclusão ocupa a linha inteira. */}
      <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
        {situacao === "publicado" && <Arquivar id={id} titulo={titulo} />}
        <Excluir id={id} titulo={titulo} situacao={situacao} />
      </div>
    </div>
  );
}
