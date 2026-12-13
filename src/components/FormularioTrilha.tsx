"use client";
// O formulário de criar e editar uma trilha (feature 019, RF-001 a RF-010): nome, descrição, escolher estudos, ordenar com "Subir" e "Descer" (sem arrastar,
// tudo por teclado, com o foco acompanhando o item e o anúncio da nova posição), observação curta em cada passo e remover. O que a pessoa escreve fica no
// estado da tela e NUNCA se perde em erro: nem em conflito de edição (a trilha mudou em outro aparelho), nem em falha de rede.
// A regra final (escopo, limites, versão) é do banco; aqui só se espelham os limites para a pessoa vê-los.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icone } from "@/components/base/Icone";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { MensagemErro } from "@/components/MensagemErro";
import { SeletorEstudosTrilha } from "@/components/SeletorEstudosTrilha";
import { mudarEstadoTrilha, salvarTrilha } from "@/app/(app)/estudos/trilhas/acoes";
import type { EstudoParaEscolher } from "@/lib/trilhas/consultas";
import { MAX_DESCRICAO, MAX_NOME, MAX_OBSERVACAO, MAX_PASSOS, MAX_TRILHAS_POR_ESCOPO } from "@/lib/trilhas/limites";
import { adicionar, descer, remover, subir, type PassoEditavel } from "@/lib/trilhas/ordem";

export type PassoDoFormulario = PassoEditavel & { titulo: string; situacao_estudo?: string };

type Props = {
  modo: "criar" | "editar";
  id?: string;
  versao?: number;
  /** "geral" ou o id do ministério (na criação); na edição só o nome do escopo. */
  escopo: string;
  escopoNome: string;
  situacao: "rascunho" | "publicado" | "arquivado";
  inicial: { nome: string; descricao: string; passos: PassoDoFormulario[] };
  estudos: EstudoParaEscolher[];
};

const MSG_SEM_CONEXAO = "Sem conexão. Verifique a internet e tente de novo. Nada do que você escreveu foi perdido.";
const AREA = `${CLASSES_CAMPO} w-full`;

export function FormularioTrilha({ modo, id, versao, escopo, escopoNome, situacao, inicial, estudos }: Props) {
  const router = useRouter();
  const [nome, setNome] = useState(inicial.nome);
  const [descricao, setDescricao] = useState(inicial.descricao);
  const [passos, setPassos] = useState<PassoDoFormulario[]>(inicial.passos);
  const [erro, setErro] = useState<string | undefined>();
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [publicando, setPublicando] = useState(false); // qual dos dois botões está salvando (só ele mostra o indicador)
  const [alerta, setAlerta] = useState("");
  const [confirmarRetirada, setConfirmarRetirada] = useState(false);
  const foco = useRef<{ estudoId: string; acao: "subir" | "descer" | "remover" } | null>(null);
  const titulos = useMemo(() => new Map([...estudos.map((e) => [e.id, e.titulo] as const), ...inicial.passos.map((p) => [p.estudoId, p.titulo] as const)]), [estudos, inicial.passos]);

  // Depois de mover um passo, o foco acompanha o botão do mesmo passo (se ele não puder mais subir ou descer, vai para o outro).
  useEffect(() => {
    const alvo = foco.current;
    if (!alvo) return;
    foco.current = null;
    const doPasso = document.querySelectorAll<HTMLButtonElement>(`[data-passo="${alvo.estudoId}"]`);
    const preferido = Array.from(doPasso).find((b) => b.dataset.acao === alvo.acao && !b.disabled);
    (preferido ?? Array.from(doPasso).find((b) => !b.disabled))?.focus();
  }, [passos]);

  const retirados = inicial.passos.filter((p) => !passos.some((q) => q.estudoId === p.estudoId));
  const avisaRetirada = situacao === "publicado" && retirados.length > 0;

  function mover(indice: number, acao: "subir" | "descer") {
    const p = passos[indice];
    const novoIndice = acao === "subir" ? indice - 1 : indice + 1;
    setPassos(acao === "subir" ? subir(passos, indice) : descer(passos, indice));
    foco.current = { estudoId: p.estudoId, acao };
    setAlerta(`“${p.titulo}” movido para a posição ${novoIndice + 1} de ${passos.length}.`);
  }
  function tirar(indice: number) {
    const p = passos[indice];
    setPassos(remover(passos, indice));
    setAlerta(`“${p.titulo}” removido da trilha.`);
    setConfirmarRetirada(false);
  }
  function incluir(e: EstudoParaEscolher) {
    const nova = adicionar(passos, e.id, MAX_PASSOS);
    if (nova.length === passos.length) return; // repetido ou no limite: o seletor já explica
    setPassos([...passos, { ...nova[nova.length - 1], titulo: e.titulo }]);
    setAlerta(`“${e.titulo}” adicionado como passo ${passos.length + 1}.`);
    setConfirmarRetirada(false);
  }
  function mudarObservacao(indice: number, texto: string) {
    setPassos(passos.map((p, i) => (i === indice ? { ...p, observacao: texto } : p)));
  }

  async function salvar(publicarDepois: boolean) {
    if (avisaRetirada && !confirmarRetirada) {
      setConfirmarRetirada(true);
      setErro(undefined);
      return;
    }
    if (ocupado) return;
    setPublicando(publicarDepois);
    setOcupado(true);
    setErro(undefined);
    setConflito(false);
    try {
      const r = await salvarTrilha({
        id,
        escopo,
        versao,
        nome,
        descricao,
        passos: passos.map(({ estudoId, observacao }) => ({ estudoId, observacao })),
      });
      if (!r.ok) {
        setErro(r.erro);
        setConflito(r.codigo === "conflito_versao");
        setConfirmarRetirada(false);
        return;
      }
      if (publicarDepois) {
        const p = await mudarEstadoTrilha(r.id, r.versao, "publicar");
        if (!p.ok) {
          // Salvou, mas não publicou: recarrega a edição (versão nova) e diz o motivo, sem perder nada.
          router.replace(`/estudos/trilhas/gerenciar/${r.id}?alerta=salva-sem-publicar&erro=${encodeURIComponent(p.codigo ?? "")}`);
          router.refresh();
          return;
        }
        router.replace(`/estudos/trilhas/gerenciar/${r.id}?alerta=publicada`);
        router.refresh();
        return;
      }
      router.replace(`/estudos/trilhas/gerenciar/${r.id}?alerta=salva`);
      router.refresh();
    } catch {
      setErro(MSG_SEM_CONEXAO);
    } finally {
      setOcupado(false);
    }
  }

  const usados = new Set(passos.map((p) => p.estudoId));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void salvar(false);
      }}
      className="flex flex-col gap-5"
      data-testid="formulario-trilha"
    >
      <p className="text-base text-tinta-suave">
        Para: <strong>{escopoNome}</strong>
        {modo === "criar" ? " (o escopo não muda depois de criada)" : ""}. Cada grupo pode ter até {MAX_TRILHAS_POR_ESCOPO} trilhas e cada trilha até {MAX_PASSOS} passos.
      </p>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="trilha-nome" className={CLASSES_ROTULO}>
          Nome da trilha
        </label>
        <input id="trilha-nome" value={nome} maxLength={MAX_NOME} onChange={(e) => setNome(e.target.value)} className={AREA} aria-describedby="trilha-nome-dica" />
        <p id="trilha-nome-dica" className={CLASSES_DICA}>
          {nome.length} de {MAX_NOME} caracteres
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="trilha-descricao" className={CLASSES_ROTULO}>
          Descrição curta (opcional)
        </label>
        <textarea id="trilha-descricao" value={descricao} maxLength={MAX_DESCRICAO} rows={3} onChange={(e) => setDescricao(e.target.value)} className={AREA} aria-describedby="trilha-descricao-dica" />
        <p id="trilha-descricao-dica" className={CLASSES_DICA}>
          {descricao.length} de {MAX_DESCRICAO} caracteres
        </p>
      </div>

      <section aria-labelledby="titulo-passos" className="flex flex-col gap-3">
        <h2 id="titulo-passos" className="text-xl text-tinta">
          Passos ({passos.length} de {MAX_PASSOS})
        </h2>
        <p className={CLASSES_DICA}>A ordem é uma sugestão para quem estuda: ninguém fica impedido de abrir um estudo fora de ordem.</p>
        <p role="status" aria-live="polite" className="sr-only" data-testid="anuncio-passos">
          {alerta}
        </p>
        {passos.length === 0 ? (
          <p className="rounded-controle border border-borda bg-superficie p-3 text-base text-tinta-suave">Ainda não há passos. Escolha estudos abaixo.</p>
        ) : (
          <ol className="flex flex-col gap-3" aria-label="Passos da trilha">
            {passos.map((p, i) => {
              const indisponivel = p.situacao_estudo !== undefined && p.situacao_estudo !== "publicado";
              return (
                <li key={p.estudoId} className="flex flex-col gap-2 rounded-cartao border border-borda bg-superficie p-4" data-testid="passo-editavel">
                  <p className="break-words text-[17px] font-extrabold leading-snug text-tinta">
                    <span aria-hidden="true">{i + 1}. </span>
                    <span className="sr-only">Passo {i + 1}: </span>
                    {titulos.get(p.estudoId) ?? p.titulo}
                  </p>
                  {indisponivel && (
                    <p className="flex items-start gap-2 rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-2 text-sm font-bold text-atencao-texto" data-testid="passo-indisponivel">
                      <Icone nome="alerta" tamanho={20} className="mt-px shrink-0" />
                      <span>Indisponível agora ({p.situacao_estudo === "arquivado" ? "estudo arquivado" : p.situacao_estudo === "rascunho" ? "estudo em rascunho" : "sem acesso ao estudo"}): leitores não o veem. Para publicar a trilha, publique o estudo ou retire o passo.</span>
                    </p>
                  )}
                  <label htmlFor={`obs-${p.estudoId}`} className={CLASSES_ROTULO}>
                    Observação do passo (opcional)
                  </label>
                  <input
                    id={`obs-${p.estudoId}`}
                    value={p.observacao}
                    maxLength={MAX_OBSERVACAO}
                    onChange={(e) => mudarObservacao(i, e.target.value)}
                    className={AREA}
                    placeholder="Ex.: leia antes do encontro de sábado"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button type="button" data-passo={p.estudoId} data-acao="subir" disabled={i === 0} onClick={() => mover(i, "subir")} aria-label={`Subir: ${p.titulo} (passo ${i + 1})`} className={classesBotao("secundario")}>
                      <span aria-hidden="true">↑ </span>Subir
                    </button>
                    <button type="button" data-passo={p.estudoId} data-acao="descer" disabled={i === passos.length - 1} onClick={() => mover(i, "descer")} aria-label={`Descer: ${p.titulo} (passo ${i + 1})`} className={classesBotao("secundario")}>
                      <span aria-hidden="true">↓ </span>Descer
                    </button>
                    <button type="button" data-passo={p.estudoId} data-acao="remover" onClick={() => tirar(i)} aria-label={`Remover: ${p.titulo}`} className={classesBotao("secundario")}>
                      Remover
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <SeletorEstudosTrilha estudos={estudos} usados={usados} totalPassos={passos.length} onAdicionar={incluir} />

      {avisaRetirada && (
        <p role="status" className="rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base font-medium text-atencao-texto" data-testid="alerta-retirada">
          Você retirou {retirados.length === 1 ? "um passo" : `${retirados.length} passos`} de uma trilha publicada. Isso muda o progresso de quem já {retirados.length === 1 ? "o concluiu" : "os concluiu"}: eles deixam de contar na trilha (as conclusões dos estudos continuam guardadas).
          {confirmarRetirada ? " Toque em salvar de novo para confirmar." : ""}
        </p>
      )}
      <MensagemErro texto={erro} />
      {conflito && id && (
        <p className="text-base text-tinta">
          <Link href={`/estudos/trilhas/gerenciar/${id}`} target="_blank" rel="noopener" className={`${classesBotao("link")} inline-flex font-bold`}>
            Ver a versão atual (abre em outra aba)
          </Link>
          . O que você escreveu continua aqui; compare e depois recarregue esta página.
        </p>
      )}

      <BarraDeAcao>
        <BotaoDeAcao type="submit" tamanho="formulario" disabled={conflito || (ocupado && publicando)} ocupado={ocupado && !publicando} textoOcupado="Salvando..." data-testid="salvar-trilha">
          {confirmarRetirada ? "Salvar mesmo assim" : modo === "criar" ? "Salvar como rascunho" : "Salvar"}
        </BotaoDeAcao>
        {situacao === "rascunho" && (
          <BotaoDeAcao variante="secundario" tamanho="formulario" disabled={conflito || (ocupado && !publicando)} ocupado={ocupado && publicando} textoOcupado="Publicando..." onClick={() => void salvar(true)} data-testid="salvar-e-publicar-trilha">
            Salvar e publicar
          </BotaoDeAcao>
        )}
      </BarraDeAcao>
    </form>
  );
}
