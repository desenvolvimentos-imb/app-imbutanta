"use client";
// Formulário de criar e editar informativo. Na criação o escopo é escolhido (ou já vem definido, para quem
// lidera um só ministério); na edição ele aparece só para LEITURA, e não existe campo para mudá-lo
// (RF-001: para mudar o escopo, cria-se outro informativo). Validade, fixado e público entram nas histórias
// seguintes, no bloco "opções" (o campo oculto `opcoes` avisa o servidor de que o formulário os tem).
// "Público" só aparece ao administrador e só em informativo geral (o banco confere de novo).
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import {
  FormularioEmSecoes,
  SecaoDeFormulario,
} from "@/components/padroes/FormularioEmSecoes";
import { useActionState, useState } from "react";
import { Opcao } from "@/components/base/Opcao";
import { BotaoEnviar } from "@/components/Botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { CampoImagem, type EstadoImagem } from "@/components/CampoImagem";
import { EditorTexto } from "@/components/EditorTexto";
import { AlertaLimiteFixados } from "@/components/AlertaLimiteFixados";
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
      {estado.fixados && <AlertaLimiteFixados fixados={estado.fixados} />}
      {modo === "editar" && (
        <input type="hidden" name="id" value={informativo.id} />
      )}
      <input type="hidden" name="opcoes" value="1" />

      <FormularioEmSecoes>
        <SecaoDeFormulario>
          {modo === "criar" ? (
            escopos.length === 1 ? (
              <div>
                <p className={CLASSES_ROTULO}>
                  Para quem é
                </p>
                <p className="text-base text-tinta">{escopos[0].nome}</p>
                <input type="hidden" name="escopo" value={escopos[0].valor} />
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="escopo"
                  className={CLASSES_ROTULO}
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
                  className={CLASSES_CAMPO}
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
                    className={CLASSES_ERRO}
                  >
                    {erros.escopo}
                  </p>
                )}
              </div>
            )
          ) : (
            <div>
              <p className={CLASSES_ROTULO}>
                Para quem é
              </p>
              <p
                className="text-base text-tinta"
                data-testid="escopo-leitura"
              >
                {informativo.ministerio_nome ?? "Geral (toda a igreja)"}
              </p>
              <p className={CLASSES_DICA}>
                O escopo não muda depois de criado. Para mudar, crie outro
                informativo.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="titulo"
              className={CLASSES_ROTULO}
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
              className={CLASSES_CAMPO}
            />
            <p
              id="titulo-contador"
              className={CLASSES_DICA}
              aria-live="polite"
            >
              {titulo.length} de {MAX_TITULO}
            </p>
            {erros.titulo && (
              <p id="titulo-erro" className={CLASSES_ERRO}>
                {erros.titulo}
              </p>
            )}
          </div>
        </SecaoDeFormulario>

        <SecaoDeFormulario>
          <fieldset className="flex flex-col gap-4 rounded-cartao border border-borda bg-superficie p-4">
            <legend className="px-1 font-titulo text-lg font-extrabold text-tinta">
              Opções
            </legend>
            <Opcao
              tipo="caixa"
              id="fixado"
              name="fixado"
              defaultChecked={informativo?.fixado ?? false}
              rotulo="Fixado (fica no topo da lista)"
              dica="No máximo 3 informativos publicados fixados por escopo (geral, e cada ministério). Só conta depois de publicado."
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="validade"
                className={CLASSES_ROTULO}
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
                className={CLASSES_CAMPO}
              />
              <p id="validade-ajuda" className={CLASSES_DICA}>
                O informativo aparece até o fim deste dia e depois vai para
                Arquivados.
              </p>
              {erros.validade && (
                <p
                  id="validade-erro"
                  className={CLASSES_ERRO}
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

      {!publicadoAgora && podePublicar && (
        <p className={CLASSES_DICA}>Visualizar salva o rascunho e mostra como os leitores verão.</p>
      )}
      {/* A ordem no HTML não muda: o primeiro botão ("Salvar") é o que o Enter envia, e ele é o principal da barra. Com três botões,
          no celular eles dividem a barra em partes iguais (o texto pode quebrar em duas linhas). */}
      <BarraDeAcao className="max-lg:[&>*]:!flex-1 max-lg:[&>*]:px-2">
        {podePublicar ? (
          <>
            <BotaoEnviar tamanho="formulario" name="acao" value="salvar" disabled={preparando}>
              Salvar rascunho
            </BotaoEnviar>
            <BotaoEnviar tamanho="formulario" variante="secundario" name="acao" value="visualizar" disabled={preparando}>
              Visualizar
            </BotaoEnviar>
            <BotaoEnviar tamanho="formulario" variante="secundario" name="acao" value="publicar" disabled={preparando}>
              Publicar
            </BotaoEnviar>
          </>
        ) : (
          <>
            <BotaoEnviar tamanho="formulario" name="acao" value="salvar" disabled={preparando}>
              Salvar alterações
            </BotaoEnviar>
            <BotaoEnviar tamanho="formulario" variante="secundario" name="acao" value="visualizar" disabled={preparando}>
              Visualizar
            </BotaoEnviar>
          </>
        )}
      </BarraDeAcao>
    </form>
  );
}
