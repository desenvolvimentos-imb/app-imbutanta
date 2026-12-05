"use client";
// Formulário de criar e editar informativo. Na criação o escopo é escolhido (ou já vem definido, para quem
// lidera um só ministério); na edição ele aparece só para LEITURA, e não existe campo para mudá-lo
// (RF-001: para mudar o escopo, cria-se outro informativo). Validade, fixado e público entram nas histórias
// seguintes, no bloco "opções" (o campo oculto `opcoes` avisa o servidor de que o formulário os tem).
// "Público" só aparece ao administrador e só em informativo geral (o banco confere de novo).
import {
  AcoesDoFormulario,
  FormularioEmSecoes,
  SecaoDeFormulario,
} from "@/components/padroes/FormularioEmSecoes";
import { useActionState, useState } from "react";
import { BotaoEnviar } from "@/components/Botao";
import { CampoImagem, type EstadoImagem } from "@/components/CampoImagem";
import { EditorTexto } from "@/components/EditorTexto";
import { AvisoLimiteFixados } from "@/components/AvisoLimiteFixados";
import { ConfirmarPublico } from "@/components/ConfirmarPublico";
import { MensagemErro } from "@/components/MensagemErro";
import type { EstadoInformativo } from "@/lib/informativos/estado";
import type { InformativoParaGestao } from "@/lib/informativos/consultas";
import { MAX_TITULO } from "@/lib/informativos/validacao";
import {
  criarInformativo,
  salvarInformativo,
} from "@/app/(app)/informativos/gerenciar/acoes";

export type OpcaoDeEscopo = { valor: string; nome: string };

type Props = { administrador: boolean } & (
  | { modo: "criar"; escopos: OpcaoDeEscopo[]; informativo?: undefined }
  | { modo: "editar"; informativo: InformativoParaGestao; escopos?: undefined }
);

export function FormularioInformativo(props: Props) {
  const { modo, informativo } = props;
  const [estado, acao] = useActionState<EstadoInformativo, FormData>(
    modo === "criar" ? criarInformativo : salvarInformativo,
    {},
  );
  const [imagem, setImagem] = useState<EstadoImagem>({
    acao: "manter",
    alt: informativo?.imagem_alt ?? "",
  });
  const [preparando, setPreparando] = useState(false);
  const [titulo, setTitulo] = useState(informativo?.titulo ?? "");
  const [escopoEscolhido, setEscopoEscolhido] = useState(
    props.modo === "criar" && props.escopos.length === 1
      ? props.escopos[0].valor
      : "",
  );

  const imagemAtual =
    informativo?.imagem_alt && informativo.imagem_versao
      ? {
          id: informativo.id,
          alt: informativo.imagem_alt,
          versao: informativo.imagem_versao,
        }
      : null;
  const publicadoAgora = informativo?.situacao_efetiva === "publicado";
  const podePublicar =
    modo === "criar" || informativo?.situacao_efetiva === "rascunho";

  // Os dois arquivos da imagem NÃO vêm de um campo de arquivo (o React limparia o campo ao enviar): saem do
  // estado do formulário, assim sobrevivem a um erro de validação.
  async function enviar(formData: FormData) {
    formData.set("imagem_acao", imagem.acao);
    if (imagem.acao === "substituir" && imagem.leitura && imagem.miniatura) {
      formData.set("imagem_alt", imagem.alt);
      formData.set(
        "imagem_leitura",
        new File([imagem.leitura], "leitura.jpg", { type: "image/jpeg" }),
      );
      formData.set(
        "imagem_miniatura",
        new File([imagem.miniatura], "miniatura.jpg", { type: "image/jpeg" }),
      );
    } else {
      formData.delete("imagem_alt");
    }
    acao(formData);
  }

  const erros = estado.erros ?? {};
  const escopos = props.modo === "criar" ? props.escopos : [];
  // "Público" só no GERAL e só para o administrador; em informativo de ministério a opção nem existe.
  const mostraPublico =
    props.administrador &&
    (modo === "criar"
      ? escopoEscolhido === "geral"
      : informativo.ministerio_id === null);

  return (
    <form action={enviar} noValidate className="flex flex-col gap-5">
      <MensagemErro texto={estado.fixados ? undefined : estado.erro} />
      {estado.fixados && <AvisoLimiteFixados fixados={estado.fixados} />}
      {modo === "editar" && (
        <input type="hidden" name="id" value={informativo.id} />
      )}
      <input type="hidden" name="opcoes" value="1" />

      <FormularioEmSecoes>
        <SecaoDeFormulario>
          {modo === "criar" ? (
            escopos.length === 1 ? (
              <div>
                <p className="text-base font-medium text-slate-900">
                  Para quem é
                </p>
                <p className="text-base text-slate-900">{escopos[0].nome}</p>
                <input type="hidden" name="escopo" value={escopos[0].valor} />
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="escopo"
                  className="text-base font-medium text-slate-900"
                >
                  Para quem é
                </label>
                <select
                  id="escopo"
                  name="escopo"
                  required
                  defaultValue={estado.valores?.escopo ?? ""}
                  onChange={(e) => setEscopoEscolhido(e.currentTarget.value)}
                  aria-invalid={erros.escopo ? true : undefined}
                  aria-describedby={erros.escopo ? "escopo-erro" : undefined}
                  className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
                >
                  <option value="" disabled>
                    Escolha…
                  </option>
                  {escopos.map((e) => (
                    <option key={e.valor} value={e.valor}>
                      {e.nome}
                    </option>
                  ))}
                </select>
                {erros.escopo && (
                  <p
                    id="escopo-erro"
                    className="text-sm font-medium text-red-800"
                  >
                    {erros.escopo}
                  </p>
                )}
              </div>
            )
          ) : (
            <div>
              <p className="text-base font-medium text-slate-900">
                Para quem é
              </p>
              <p
                className="text-base text-slate-900"
                data-testid="escopo-leitura"
              >
                {informativo.ministerio_nome ?? "Geral (toda a igreja)"}
              </p>
              <p className="text-sm text-slate-700">
                O escopo não muda depois de criado. Para mudar, crie outro
                informativo.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="titulo"
              className="text-base font-medium text-slate-900"
            >
              Título
            </label>
            <input
              id="titulo"
              name="titulo"
              type="text"
              required
              maxLength={MAX_TITULO}
              defaultValue={estado.valores?.titulo ?? informativo?.titulo ?? ""}
              onChange={(e) => setTitulo(e.currentTarget.value)}
              aria-invalid={erros.titulo ? true : undefined}
              aria-describedby={
                erros.titulo ? "titulo-erro" : "titulo-contador"
              }
              className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
            />
            <p
              id="titulo-contador"
              className="text-sm text-slate-700"
              aria-live="polite"
            >
              {titulo.length} de {MAX_TITULO}
            </p>
            {erros.titulo && (
              <p id="titulo-erro" className="text-sm font-medium text-red-800">
                {erros.titulo}
              </p>
            )}
          </div>
        </SecaoDeFormulario>

        <SecaoDeFormulario>
          <fieldset className="flex flex-col gap-4 rounded-lg border border-slate-400 p-3">
            <legend className="px-1 text-base font-medium text-slate-900">
              Opções
            </legend>
            <div className="flex min-h-12 items-center gap-3">
              <input
                id="fixado"
                name="fixado"
                type="checkbox"
                defaultChecked={informativo?.fixado ?? false}
                className="h-6 w-6"
                aria-describedby="fixado-ajuda"
              />
              <label
                htmlFor="fixado"
                className="text-base font-medium text-slate-900"
              >
                Fixado (fica no topo da lista)
              </label>
            </div>
            <p id="fixado-ajuda" className="-mt-3 text-sm text-slate-700">
              No máximo 3 informativos publicados fixados por escopo (geral, e
              cada ministério). Só conta depois de publicado.
            </p>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="validade"
                className="text-base font-medium text-slate-900"
              >
                Validade (opcional)
              </label>
              <input
                id="validade"
                name="validade"
                type="date"
                defaultValue={informativo?.validade ?? ""}
                aria-describedby={
                  erros.validade ? "validade-erro" : "validade-ajuda"
                }
                aria-invalid={erros.validade ? true : undefined}
                className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
              />
              <p id="validade-ajuda" className="text-sm text-slate-700">
                O informativo aparece até o fim deste dia e depois vai para
                Arquivados.
              </p>
              {erros.validade && (
                <p
                  id="validade-erro"
                  className="text-sm font-medium text-red-800"
                >
                  {erros.validade}
                </p>
              )}
            </div>
            {mostraPublico && (
              <ConfirmarPublico
                key={estado.valores?.publico ?? "p"}
                inicial={informativo?.publico ?? false}
                situacao={
                  modo === "criar" || !informativo
                    ? "novo"
                    : informativo.situacao_efetiva
                }
              />
            )}
          </fieldset>
        </SecaoDeFormulario>

        <SecaoDeFormulario larga>
          <EditorTexto
            defaultValue={estado.valores?.texto ?? informativo?.texto ?? ""}
            erro={erros.texto}
          />
          <CampoImagem
            atual={imagemAtual}
            valor={imagem}
            aoMudar={setImagem}
            aoPreparar={setPreparando}
            erro={erros.imagem}
          />
        </SecaoDeFormulario>
      </FormularioEmSecoes>

      <AcoesDoFormulario>
        {podePublicar ? (
          <>
            <BotaoEnviar
              variante="secundario"
              name="acao"
              value="salvar"
              disabled={preparando}
            >
              Salvar rascunho
            </BotaoEnviar>
            <BotaoEnviar
              variante="secundario"
              name="acao"
              value="visualizar"
              disabled={preparando}
            >
              Visualizar
            </BotaoEnviar>
            <BotaoEnviar name="acao" value="publicar" disabled={preparando}>
              Publicar
            </BotaoEnviar>
          </>
        ) : (
          <>
            <BotaoEnviar name="acao" value="salvar" disabled={preparando}>
              Salvar alterações
            </BotaoEnviar>
            <BotaoEnviar
              variante="secundario"
              name="acao"
              value="visualizar"
              disabled={preparando}
            >
              Visualizar
            </BotaoEnviar>
          </>
        )}
        {!publicadoAgora && podePublicar && (
          <p className="text-sm text-slate-700">
            Visualizar salva o rascunho e mostra como os leitores verão.
          </p>
        )}
      </AcoesDoFormulario>
    </form>
  );
}
