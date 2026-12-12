"use client";
// O editor de estudos (criar e editar). Todo o conteúdo vive no estado do editor (`useReducer` sobre as funções puras de
// `lib/estudos/editor.ts`); a gravação é uma Server Action que recebe o conteúdo inteiro. Por isso NADA se perde em erro:
// título, resumo e blocos continuam na tela, com a mensagem no topo e junto do campo. "Salvar" só liga quando algo mudou, e
// `AlertaSair` pergunta antes de abandonar o que não foi salvo.
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import {
  FormularioEmSecoes,
  SecaoDeFormulario,
} from "@/components/padroes/FormularioEmSecoes";
import { useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icone } from "@/components/base/Icone";
import { AlertaSair } from "@/components/AlertaSair";
import { CampoCapa } from "@/components/CampoCapa";
import { EditorBlocos } from "@/components/EditorBlocos";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import {
  editarCampo,
  marcarSalvo,
  trocarIdsDeImagens,
  type EstadoEditor,
} from "@/lib/estudos/editor";
import { MAX_FOTOS_POR_ESTUDO } from "@/lib/estudos/imagem";
import {
  MENSAGEM_SEM_CONEXAO,
  salvarComImagens,
  type ImagemLocal,
} from "@/lib/estudos/salvar-cliente";
import { MAX_RESUMO, MAX_TITULO } from "@/lib/estudos/validacao";
import {
  enviarImagem,
  mudarEstado,
  salvarEstudo,
} from "@/app/(app)/estudos/gerenciar/acoes";

export type OpcaoDeEscopo = { valor: string; nome: string };

type Props =
  | { modo: "criar"; escopos: OpcaoDeEscopo[]; inicial: EstadoEditor }
  | {
      modo: "editar";
      id: string;
      escopoNome: string;
      situacao: "rascunho" | "publicado" | "arquivado";
      inicial: EstadoEditor;
    };

type Falha = {
  mensagem: string;
  campo?: "escopo" | "titulo" | "resumo" | "capa";
  bloco?: number;
};

const MSG_SEM_CONEXAO = MENSAGEM_SEM_CONEXAO;

/** Uma imagem por chamada: o corpo da requisição cabe no limite mesmo com várias fotos no estudo. */
function enviarImagemAoServidor(dados: ImagemLocal) {
  const formulario = new FormData();
  formulario.set("papel", dados.papel);
  formulario.set("largura", String(dados.largura));
  formulario.set("altura", String(dados.altura));
  formulario.set("leitura", dados.leitura, "leitura.jpg");
  if (dados.miniatura)
    formulario.set("miniatura", dados.miniatura, "miniatura.jpg");
  return enviarImagem(formulario);
}

const aplicarMudanca = (
  estado: EstadoEditor,
  mudanca: (e: EstadoEditor) => EstadoEditor,
) => mudanca(estado);

type Destino = "ficar" | "previa" | "publicar";

export function FormularioEstudo(props: Props) {
  const { modo } = props;
  const router = useRouter();
  const [estado, aplicar] = useReducer(aplicarMudanca, props.inicial);
  const [escopo, setEscopo] = useState(
    props.modo === "criar" && props.escopos.length === 1
      ? props.escopos[0].valor
      : "",
  );
  const [salvando, setSalvando] = useState(false);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [alerta, setAlerta] = useState<string | null>(null);
  const cabecalho = useRef<HTMLDivElement>(null);
  // Imagens escolhidas agora (só no navegador até o Salvar) e as que já subiram numa tentativa que falhou.
  const locais = useRef<Record<string, ImagemLocal>>({});
  const enviadas = useRef<Record<string, string>>({});
  const [preparando, setPreparando] = useState(0);

  const id = props.modo === "editar" ? props.id : null;
  const podePublicar = modo === "criar" || props.situacao === "rascunho";
  // Em criação, "Salvar" liga quando há algo escrito; na edição, quando algo mudou.
  const podeSalvar = estado.alterado && !salvando && preparando === 0;
  const ocupado = salvando || preparando > 0;
  const fotosUsadas =
    (estado.capa ? 1 : 0) +
    estado.blocos.reduce(
      (soma, b) => soma + (b.tipo === "fotos" ? b.fotos.length : 0),
      0,
    );
  const imagens = {
    registrar: (imagemId: string, imagem: ImagemLocal) => {
      locais.current = { ...locais.current, [imagemId]: imagem };
    },
    esquecer: (imagemId: string) => {
      locais.current = Object.fromEntries(
        Object.entries(locais.current).filter(([id]) => id !== imagemId),
      );
    },
    vagas: MAX_FOTOS_POR_ESTUDO - fotosUsadas,
    aoPreparar: (p: boolean) =>
      setPreparando((n) => Math.max(0, n + (p ? 1 : -1))),
  };

  function mostrarFalha(f: Falha) {
    setFalha(f);
    setAlerta(null);
    cabecalho.current?.scrollIntoView({ block: "start" });
  }

  async function salvar(destino: Destino) {
    setSalvando(true);
    setFalha(null);
    setAlerta(null);
    try {
      const resposta = await salvarComImagens({
        estado,
        escopo: escopo || undefined,
        id: id ?? undefined,
        locais: locais.current,
        enviadas: enviadas.current,
        acoes: { enviarImagem: enviarImagemAoServidor, salvarEstudo },
      });
      enviadas.current = resposta.enviadas;
      if (!resposta.ok) {
        mostrarFalha({
          mensagem: resposta.erro,
          campo: resposta.campo,
          bloco: resposta.bloco,
        });
        return;
      }
      // As imagens novas agora têm o id do servidor; nada mais a enviar.
      const idsDoServidor = resposta.enviadas;
      enviadas.current = {};
      locais.current = {};
      aplicar((e) => marcarSalvo(trocarIdsDeImagens(e, idsDoServidor)));
      if (destino === "publicar") {
        const publicado = await mudarEstado(resposta.id, "publicar");
        if (!publicado.ok) {
          // Salvou, mas não publicou: vai para a edição do estudo (já criado) com o motivo na tela.
          router.replace(
            `/estudos/gerenciar/${resposta.id}?erro=${encodeURIComponent(publicado.codigo ?? "erro")}`,
          );
          return;
        }
        router.replace(`/estudos/gerenciar/${resposta.id}?alerta=publicado`);
        return;
      }
      if (destino === "previa") {
        router.push(`/estudos/gerenciar/${resposta.id}/visualizar`);
        return;
      }
      if (modo === "criar") {
        router.replace(`/estudos/gerenciar/${resposta.id}?alerta=salvo`);
        return;
      }
      setAlerta("Estudo salvo.");
    } catch {
      // Falha de rede (ou do servidor fora do ar): o estado do editor continua intacto.
      mostrarFalha({ mensagem: MSG_SEM_CONEXAO });
    } finally {
      setSalvando(false);
    }
  }

  const erroEscopo = falha?.campo === "escopo" ? falha.mensagem : undefined;
  const erroTitulo = falha?.campo === "titulo" ? falha.mensagem : undefined;
  const erroResumo = falha?.campo === "resumo" ? falha.mensagem : undefined;
  const erroCapa = falha?.campo === "capa" ? falha.mensagem : undefined;
  const erroBloco = falha?.bloco
    ? { posicao: falha.bloco, mensagem: falha.mensagem }
    : null;

  return (
    <form
      noValidate
      onSubmit={(e) => e.preventDefault()}
      className="flex flex-col gap-6"
      aria-busy={ocupado || undefined}
    >
      <AlertaSair alterado={estado.alterado} />
      <div ref={cabecalho} className="flex flex-col gap-3 scroll-mt-4">
        <MensagemErro texto={falha?.mensagem} />
        <MensagemInfo texto={alerta ?? undefined} />
      </div>

      <p
        className="flex items-start gap-2.5 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base font-medium text-atencao-texto"
        data-testid="lembrete-privacidade"
      >
        <Icone nome="alerta" tamanho={22} className="mt-px" />
        <span>
          Não escreva dados pessoais de membros (nomes, telefones, saúde, família)
          nos estudos.
        </span>
      </p>

      <FormularioEmSecoes>
        <SecaoDeFormulario>
          {props.modo === "criar" ? (
            props.escopos.length === 1 ? (
              <div>
                <p className={CLASSES_ROTULO}>
                  Para quem é
                </p>
                <p className="text-base text-tinta">
                  {props.escopos[0].nome}
                </p>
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
                  required
                  value={escopo}
                  onChange={(e) => setEscopo(e.currentTarget.value)}
                  aria-invalid={erroEscopo ? true : undefined}
                  aria-describedby={erroEscopo ? "escopo-erro" : undefined}
                  className={CLASSES_CAMPO}
                >
                  <option value="" disabled>
                    Escolha…
                  </option>
                  {props.escopos.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.nome}
                    </option>
                  ))}
                </select>
                {erroEscopo && (
                  <p
                    id="escopo-erro"
                    className={CLASSES_ERRO}
                  >
                    {erroEscopo}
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
                {props.escopoNome}
              </p>
              <p className={CLASSES_DICA}>
                O escopo não muda depois de criado. Para mudar, crie outro
                estudo.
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
              type="text"
              required
              maxLength={MAX_TITULO}
              value={estado.titulo}
              onChange={(e) => {
                // Lê o valor AGORA: o React limpa `currentTarget` antes de a mudança ser aplicada ao estado.
                const valor = e.currentTarget.value;
                aplicar((s) => editarCampo(s, "titulo", valor));
              }}
              aria-invalid={erroTitulo ? true : undefined}
              aria-describedby={erroTitulo ? "titulo-erro" : "titulo-contador"}
              className={CLASSES_CAMPO}
            />
            <p
              id="titulo-contador"
              className={CLASSES_DICA}
              aria-live="polite"
            >
              {estado.titulo.length} de {MAX_TITULO}
            </p>
            {erroTitulo && (
              <p id="titulo-erro" className={CLASSES_ERRO}>
                {erroTitulo}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="resumo"
              className={CLASSES_ROTULO}
            >
              Resumo
            </label>
            <textarea
              id="resumo"
              required
              rows={3}
              maxLength={MAX_RESUMO}
              value={estado.resumo}
              onChange={(e) => {
                // Lê o valor AGORA: o React limpa `currentTarget` antes de a mudança ser aplicada ao estado.
                const valor = e.currentTarget.value;
                aplicar((s) => editarCampo(s, "resumo", valor));
              }}
              aria-invalid={erroResumo ? true : undefined}
              aria-describedby={erroResumo ? "resumo-erro" : "resumo-contador"}
              className={`${CLASSES_CAMPO} py-3`}
            />
            <p
              id="resumo-contador"
              className={CLASSES_DICA}
              aria-live="polite"
            >
              {estado.resumo.length} de {MAX_RESUMO}
            </p>
            {erroResumo && (
              <p id="resumo-erro" className={CLASSES_ERRO}>
                {erroResumo}
              </p>
            )}
          </div>
        </SecaoDeFormulario>

        <SecaoDeFormulario>
          <CampoCapa
            capa={estado.capa}
            aplicar={aplicar}
            imagens={imagens}
            erro={erroCapa}
          />
        </SecaoDeFormulario>

        <SecaoDeFormulario larga>
          <EditorBlocos
            blocos={estado.blocos}
            aplicar={aplicar}
            erroDoBloco={erroBloco}
            novoId={() => crypto.randomUUID()}
            imagens={imagens}
          />
        </SecaoDeFormulario>
      </FormularioEmSecoes>

      {/* Botões de ação (não enviam formulário: todos são type="button"), então a ordem no HTML só decide qual é o principal. */}
      <BarraDeAcao className="max-lg:[&>*]:!flex-1 max-lg:[&>*]:px-2">
        {podePublicar && (
          <button type="button" className={classesBotao("primario", "formulario")} disabled={ocupado} onClick={() => salvar("publicar")}>
            Salvar e publicar
          </button>
        )}
        <button
          type="button"
          className={classesBotao(podePublicar ? "secundario" : "primario", "formulario")}
          disabled={!podeSalvar}
          onClick={() => salvar("ficar")}
        >
          Salvar
        </button>
        <button
          type="button"
          className={classesBotao("secundario", "formulario")}
          disabled={ocupado}
          onClick={() =>
            modo === "editar" && !estado.alterado
              ? router.push(`/estudos/gerenciar/${id}/visualizar`)
              : salvar("previa")
          }
        >
          Salvar e ver a prévia
        </button>
      </BarraDeAcao>
    </form>
  );
}
