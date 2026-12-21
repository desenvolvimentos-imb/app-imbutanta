"use client";
// JANELA DE REFERÊNCIA (feature 030, T031, FR-011/FR-026/FR-027): mostra o(s) trecho(s) de uma referência sem sair da tela, com
// troca de versão, atribuição da versão e "Abrir na Bíblia". Usa a `FolhaDeAcoes` (<dialog> nativo: Esc, foco preso, retorno do
// foco a quem abriu). Só apresentação: o texto chega por `carregarCapitulo` (injetado por quem monta; em produção, o pacote
// publicado, hoje vazio). Não grava nada: a versão escolhida aqui vale só enquanto a janela está aberta; guardar preferência é
// responsabilidade de quem usa (aceite, T064+). Nenhum texto bíblico vive neste arquivo.
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { classesBotao } from "@/components/estilos-botao";
import { CreditoBiblia } from "@/components/biblia/CreditoBiblia";
import { UsarComoPadrao } from "@/components/biblia/UsarComoPadrao";
import type { Catalogo } from "@/lib/biblia/catalogo";
import { enderecoDaReferencia } from "@/lib/biblia/enderecos";
import { formatarReferencia } from "@/lib/biblia/referencias";
import { resolverReferencia, versoesComAlgum, type TrechoResolvido } from "@/lib/biblia/resolucao";
import type { CapituloJson, ReferenciaPedida } from "@/lib/biblia/validacao";

export type VersaoDaJanela = { id: string; nome: string; atribuicao: string; links?: readonly { rotulo: string; url: string }[] };
export type CapituloCarregado = CapituloJson | "erro" | "carregando";
export type CarregarCapitulo = (versao: string, livro: string, capitulo: number) => Promise<CapituloJson | null>;

const chave = (versao: string, livro: string, capitulo: number) => `${versao}|${livro}|${capitulo}`;
const faixaDoTrecho = (t: TrechoResolvido): string =>
  t.inicio === undefined ? `${t.capitulo}` : t.fim === undefined || t.fim === t.inicio ? `${t.capitulo}.${t.inicio}` : `${t.capitulo}.${t.inicio}-${t.fim}`;
const listar = (ns: readonly number[]) => ns.join(", ");

type ConteudoProps = {
  referencia: ReferenciaPedida;
  catalogo: Catalogo | null | undefined;
  versoes: readonly VersaoDaJanela[];
  versao: string;
  aoTrocarVersao: (id: string) => void;
  /** Capítulos já carregados (ou em andamento/erro), indexados por `versao|livro|capitulo`. */
  capitulos: Readonly<Record<string, CapituloCarregado>>;
  aoTentarNovamente?: (capitulo: number) => void;
  /** Só com aceite ativo: habilita "Usar como padrão" (grava a versão padrão da conta). Sem isso a troca de versão vale só enquanto a janela está aberta. */
  pessoal?: { pessoaId: string; versaoPadrao: string };
};

/** Miolo da janela, sem estado e sem <dialog>: renderizável em servidor e testável sem navegador. */
export function ConteudoDaJanela({ referencia, catalogo, versoes, versao, aoTrocarVersao, capitulos, aoTentarNovamente, pessoal }: ConteudoProps) {
  if (!catalogo || versoes.length === 0 || catalogo.versoes.length === 0) {
    return (
      <p role="status" className="text-tinta-suave">
        Nenhuma versão da Bíblia está disponível neste momento.
      </p>
    );
  }
  const disponiveis = versoes.filter((v) => versoesComAlgum(referencia, catalogo).includes(v.id));
  const atual = versoes.find((v) => v.id === versao);
  const resolvida = resolverReferencia(referencia, versao, catalogo);
  const livro = referencia.livro;

  return (
    <div className="flex flex-col gap-4">
      {disponiveis.length > 1 && (
        <nav aria-label="Versão" className="flex flex-wrap gap-2">
          {disponiveis.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => aoTrocarVersao(v.id)}
              aria-pressed={v.id === versao}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-[15px] font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${
                v.id === versao ? "border-marca bg-marca-clara text-marca" : "border-borda-controle text-tinta"
              }`}
            >
              {v.nome}
            </button>
          ))}
        </nav>
      )}

      {pessoal && atual && disponiveis.length > 1 && (
        <UsarComoPadrao pessoaId={pessoal.pessoaId} versao={versao} nomeDaVersao={atual.nome} versaoPadrao={pessoal.versaoPadrao} />
      )}

      {!resolvida.temAlgum ? (
        <p role="status" data-janela-vazia className="text-tinta-suave">
          {atual ? `Esta referência não existe em ${atual.nome}.` : "Escolha uma versão disponível."}
          {disponiveis.length > 0 && " Troque de versão para ver o texto."}
        </p>
      ) : (
        resolvida.trechos.map((t, i) => {
          const carregado = capitulos[chave(versao, livro, t.capitulo)];
          const unidades = carregado && typeof carregado === "object" ? carregado.unidades : null;
          const mostrar = unidades?.filter((u) => t.encontrados.includes(u.numero)) ?? [];
          return (
            <section key={i} aria-label={`${formatarReferencia({ livro, trechos: [referencia.trechos[i]] })}`} data-trecho className="flex flex-col gap-2">
              {referencia.trechos.length > 1 && <h3 className="text-[15px] font-bold">{faixaDoTrecho(t)}</h3>}
              {!t.capituloExiste ? (
                <p role="status" className="text-tinta-suave">
                  O capítulo {t.capitulo} não existe nesta versão.
                </p>
              ) : carregado === "erro" || carregado === undefined ? (
                carregado === "erro" ? (
                  <div role="status" className="flex flex-wrap items-center gap-2 text-tinta-suave">
                    <span>Não foi possível carregar este texto.</span>
                    <button type="button" onClick={() => aoTentarNovamente?.(t.capitulo)} className={classesBotao("link")}>
                      Tentar novamente
                    </button>
                  </div>
                ) : (
                  <p role="status" className="text-tinta-suave">Carregando o texto…</p>
                )
              ) : carregado === "carregando" ? (
                <p role="status" className="text-tinta-suave">
                  Carregando o texto…
                </p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {mostrar.map((u) => (
                    <li key={`${u.numero}${u.segmento ?? ""}`}>
                      <sup className="mr-1 text-[12px] font-bold text-tinta-suave">
                        {u.numero}
                        {u.segmento ?? ""}
                      </sup>
                      {u.texto}
                    </li>
                  ))}
                </ol>
              )}
              {t.ausentes.length > 0 && (
                <p role="status" data-faltam className="text-[14px] text-tinta-suave">
                  Em {atual?.nome ?? versao} não existe{t.ausentes.length > 1 ? "m" : ""} o{t.ausentes.length > 1 ? "s" : ""} versículo
                  {t.ausentes.length > 1 ? "s" : ""} {listar(t.ausentes)}.
                </p>
              )}
            </section>
          );
        })
      )}

      <Link href={enderecoDaReferencia(referencia, versao)} className={classesBotao("secundario")}>
        Abrir na Bíblia
      </Link>
      {atual && <CreditoBiblia atribuicao={atual.atribuicao} links={atual.links} />}
    </div>
  );
}

export type PropsJanelaReferencia = {
  /** `null` = fechada. */
  referencia: ReferenciaPedida | null;
  catalogo: Catalogo | null | undefined;
  versoes: readonly VersaoDaJanela[];
  /** Versão padrão da pessoa (ou do aparelho, para visitantes). Se não tiver a referência, cai na primeira que tiver. */
  versaoPadrao?: string;
  carregarCapitulo: CarregarCapitulo;
  aoFechar: () => void;
  /** Contexto pessoal (só com aceite); ver `ConteudoDaJanela`. */
  pessoal?: { pessoaId: string; versaoPadrao: string };
};

export function JanelaReferencia({ referencia, catalogo, versoes, versaoPadrao, carregarCapitulo, aoFechar, pessoal }: PropsJanelaReferencia) {
  // A escolha vale só para a referência aberta: ao abrir outra (ou reabrir), volta à versão padrão e nada persiste.
  const [troca, setTroca] = useState<{ para: ReferenciaPedida; versao: string } | null>(null);
  const escolhida = troca && troca.para === referencia ? troca.versao : null;
  const [capitulos, setCapitulos] = useState<Record<string, CapituloCarregado>>({});

  const jaCarregados = useRef(new Set<string>());

  const versao = useMemo(() => {
    if (!referencia || !catalogo) return "";
    const com = versoesComAlgum(referencia, catalogo);
    const prefere = [escolhida, versaoPadrao].find((v): v is string => !!v && com.includes(v));
    return prefere ?? com[0] ?? versaoPadrao ?? versoes[0]?.id ?? "";
  }, [referencia, catalogo, escolhida, versaoPadrao, versoes]);

  const tentarNovamente = (livro: string, capitulo: number) => {
    const k = chave(versao, livro, capitulo);
    jaCarregados.current.delete(k);
    setCapitulos((a) => ({ ...a, [k]: "carregando" }));
    jaCarregados.current.add(k);
    carregarCapitulo(versao, livro, capitulo).then(
      (c) => {
        if (!c) jaCarregados.current.delete(k);
        setCapitulos((a) => ({ ...a, [k]: c ?? "erro" }));
      },
      () => {
        jaCarregados.current.delete(k);
        setCapitulos((a) => ({ ...a, [k]: "erro" }));
      },
    );
  };

  useEffect(() => {
    if (!referencia || !catalogo || !versao) return;
    for (const t of resolverReferencia(referencia, versao, catalogo).trechos) {
      if (!t.capituloExiste) continue;
      const k = chave(versao, referencia.livro, t.capitulo);
      if (jaCarregados.current.has(k)) continue;
      jaCarregados.current.add(k);
      carregarCapitulo(versao, referencia.livro, t.capitulo).then(
        (c) => {
          if (!c) jaCarregados.current.delete(k);
          setCapitulos((a) => ({ ...a, [k]: c ?? "erro" }));
        },
        () => {
          jaCarregados.current.delete(k);
          setCapitulos((a) => ({ ...a, [k]: "erro" }));
        },
      );
    }
  }, [referencia, catalogo, versao, carregarCapitulo]);

  return (
    <FolhaDeAcoes aberta={referencia !== null} titulo={referencia ? formatarReferencia(referencia) : "Referência"} aoFechar={aoFechar}>
      {referencia && (
        <ConteudoDaJanela referencia={referencia} catalogo={catalogo} versoes={versoes} versao={versao} aoTrocarVersao={(v) => setTroca({ para: referencia, versao: v })} pessoal={pessoal} capitulos={capitulos} aoTentarNovamente={(capitulo) => tentarNovamente(referencia.livro, capitulo)} />
      )}
    </FolhaDeAcoes>
  );
}
