"use client";
// Ações de um informativo NA GESTÃO, conforme a situação efetiva (RF-018, RF-019, RF-020):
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
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { AvisoLimiteFixados } from "@/components/AvisoLimiteFixados";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { EstadoInformativo } from "@/lib/informativos/estado";
import {
  arquivarInformativo,
  excluirInformativo,
  publicarInformativo,
} from "@/app/(app)/informativos/gerenciar/acoes";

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
};

function Excluir({ id, titulo, situacao }: Pick<Props, "id" | "titulo" | "situacao">) {
  const [confirmando, setConfirmando] = useState(false);
  const [estadoExcluir, excluir] = useActionState<EstadoForm, FormData>(excluirInformativo, {});
  const [estadoArquivar, arquivar] = useActionState<EstadoForm, FormData>(arquivarInformativo, {});

  if (!confirmando) {
    return (
      <div className="flex flex-col gap-2">
        <MensagemErro texto={estadoExcluir.erro} />
        <button type="button" onClick={() => setConfirmando(true)} aria-label={`Excluir ${titulo}`} className={classesBotao("secundario")}>
          Excluir
        </button>
      </div>
    );
  }

  return (
    <div role="group" aria-label={`Confirmar exclusão de ${titulo}`} className="flex flex-col gap-3 rounded-lg border border-red-800 bg-red-50 p-3">
      <p className="text-base text-red-950">Excluir é definitivo e apaga também a imagem. Não dá para desfazer.</p>
      <MensagemErro texto={estadoArquivar.erro} />
      {situacao === "publicado" && (
        <form action={arquivar} className="flex flex-col gap-2">
          <p className="text-base text-red-950">Se você só quer tirar o informativo da lista, arquive: ele continua consultável.</p>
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

function Publicar({ id, titulo, volta, vencida }: { id: string; titulo: string; volta: boolean; vencida: boolean }) {
  const [estado, publicar] = useActionState<EstadoInformativo, FormData>(publicarInformativo, {});
  const rotulo = volta ? "Voltar a publicar" : "Publicar";
  return (
    <form action={publicar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.fixados ? undefined : estado.erro} />
      {estado.fixados && <AvisoLimiteFixados fixados={estado.fixados} />}
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="id" value={id} />
      {vencida && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`nova-validade-${id}`} className="text-base font-medium text-slate-900">
            A validade já passou. Informe uma nova validade ou remova a validade.
          </label>
          <input
            id={`nova-validade-${id}`}
            name="nova_validade"
            type="date"
            aria-invalid={estado.erros?.nova_validade ? true : undefined}
            className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
          />
          {estado.erros?.nova_validade && <p className="text-sm font-medium text-red-800">{estado.erros.nova_validade}</p>}
        </div>
      )}
      <BotaoEnviar aria-label={`${vencida ? `${rotulo} com esta validade` : rotulo}: ${titulo}`}>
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
  const [estado, arquivar] = useActionState<EstadoForm, FormData>(arquivarInformativo, {});
  return (
    <form action={arquivar} className="flex flex-col gap-2">
      <MensagemErro texto={estado.erro} />
      <MensagemInfo texto={estado.info} />
      <input type="hidden" name="id" value={id} />
      <BotaoEnviar variante="secundario" aria-label={`Arquivar ${titulo}`}>
        Arquivar
      </BotaoEnviar>
    </form>
  );
}

export function AcoesInformativo({ id, titulo, situacao, validadeVencida, ministerioAtivo, semEditar = false, semPublicar = false }: Props) {
  const podePublicar = !semPublicar && ministerioAtivo && (situacao === "rascunho" || situacao === "arquivado");
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        {!semEditar && (
          <Link href={`/informativos/gerenciar/${id}`} aria-label={`Editar ${titulo}`} className={classesBotao("secundario")}>
            Editar
          </Link>
        )}
        <Link href={`/informativos/gerenciar/${id}/visualizar`} aria-label={`Visualizar ${titulo}`} className={classesBotao("secundario")}>
          Visualizar
        </Link>
      </div>
      {podePublicar && (
        <Publicar id={id} titulo={titulo} volta={situacao === "arquivado"} vencida={situacao === "arquivado" && validadeVencida} />
      )}
      {!ministerioAtivo && situacao !== "publicado" && (
        <p className="rounded-lg bg-slate-100 p-3 text-base text-slate-800">
          Este ministério está desativado, por isso o informativo não pode ser publicado. Reative o ministério para publicar de novo.
        </p>
      )}
      {situacao === "publicado" && <Arquivar id={id} titulo={titulo} />}
      <Excluir id={id} titulo={titulo} situacao={situacao} />
    </div>
  );
}
