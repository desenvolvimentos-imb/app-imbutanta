// LEITOR DA BÍBLIA (feature 030, T020): escolha de versão, livro e capítulo, versículos numerados e atribuição (FR-004).
// Só apresentação: recebe do domínio as versões publicadas (com a atribuição), o catálogo e as unidades do capítulo; não
// carrega nem contém texto bíblico. Funciona sem JavaScript (links de capítulo e, no <noscript>, um formulário GET para o livro) e NÃO grava nada pessoal: posição e
// versão padrão dependem do aceite (T022, T064–T066).
import Link from "next/link";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";
import { classesBotao } from "@/components/estilos-botao";
import { RolarParaTrecho } from "@/components/biblia/RolarParaTrecho";
import { CreditoBiblia } from "@/components/biblia/CreditoBiblia";
import { UsarComoPadrao } from "@/components/biblia/UsarComoPadrao";
import { VersiculosDoCapitulo } from "@/components/biblia/VersiculosDoCapitulo";
import { LIVROS, nomeDoLivro, type Catalogo } from "@/lib/biblia/catalogo";
import type { CapituloJson } from "@/lib/biblia/validacao";

type Unidade = CapituloJson["unidades"][number];

export type VersaoDoLeitor = { id: string; nome: string; atribuicao: string; links?: readonly { rotulo: string; url: string }[] };

type Props = {
  versoes: readonly VersaoDoLeitor[];
  catalogo: Catalogo;
  versao: string;
  livro: string;
  capitulo: number;
  /** Unidades do capítulo, na ordem; `null` quando o texto não pôde ser carregado. */
  unidades: readonly Unidade[] | null;
  /** Primeiro versículo do trecho citado (vindo de uma referência); sem ele (capítulo inteiro) nada é destacado. */
  versiculoEmFoco?: number;
  /** Último versículo do trecho citado, se for intervalo. */
  versiculoFimEmFoco?: number;
  /** Só com aceite ativo (a página decide): marcar versículos e "Usar como padrão" gravam na conta. Sem isto o leitor não grava nada. */
  pessoal?: { pessoaId: string; versaoPadrao: string };
};

export const enderecoDoLeitor = (versao: string, livro: string, capitulo: number): string =>
  `/biblia?${new URLSearchParams({ versao, livro, capitulo: String(capitulo) }).toString()}`;

const classesLink = (ativo: boolean) =>
  `inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-[15px] font-semibold ${
    ativo ? "border-marca bg-marca-clara text-marca" : "border-borda-controle text-tinta"
  }`;

export function LeitorBiblia({ versoes, catalogo, versao, livro, capitulo, unidades, versiculoEmFoco, versiculoFimEmFoco, pessoal }: Props) {
  const atual = versoes.find((v) => v.id === versao);
  const livrosDaVersao = LIVROS.filter((l) => catalogo.capitulos(versao, l.id).length > 0);
  const capitulos = catalogo.capitulos(versao, livro);
  const indice = capitulos.indexOf(capitulo);
  const anterior = indice > 0 ? capitulos[indice - 1] : undefined;
  const seguinte = indice >= 0 && indice < capitulos.length - 1 ? capitulos[indice + 1] : undefined;

  const lateral = (
    <>
      <nav id="biblia-escolha" aria-label="Versão" className="flex scroll-mt-4 flex-col gap-2">
        <p className={CLASSES_ROTULO}>Versão</p>
        <div className="flex flex-wrap gap-2">
          {versoes.map((v) => (
            <Link
              key={v.id}
              href={enderecoDoLeitor(
                v.id,
                catalogo.numeros(v.id, livro, capitulo)
                  ? livro
                  : (LIVROS.find((l) => catalogo.capitulos(v.id, l.id).length > 0)?.id ?? livro),
                catalogo.numeros(v.id, livro, capitulo) ? capitulo : 1,
              )}
              aria-current={v.id === versao ? "true" : undefined}
              className={classesLink(v.id === versao)}
            >
              {v.nome}
            </Link>
          ))}
        </div>
        {pessoal && atual && <UsarComoPadrao pessoaId={pessoal.pessoaId} versao={versao} nomeDaVersao={atual.nome} versaoPadrao={pessoal.versaoPadrao} />}
      </nav>

      {/* Escolher o livro já o abre no capítulo 1 (sem botão "Ir para o livro"). */}
      <SeletorDeFiltro
        rotulo="Livro"
        opcoes={livrosDaVersao.map((l) => ({ rotulo: l.nome, href: enderecoDoLeitor(versao, l.id, 1), atual: l.id === livro }))}
      />
      {/* Sem JavaScript o <select> não navega sozinho: o formulário GET abaixo só aparece nesse caso. */}
      <noscript>
        <form method="get" action="/biblia" className="flex flex-col gap-2">
          <input type="hidden" name="versao" value={versao} />
          <input type="hidden" name="capitulo" value="1" />
          <label htmlFor="biblia-livro-sem-js" className={CLASSES_ROTULO}>
            Livro
          </label>
          <select id="biblia-livro-sem-js" name="livro" defaultValue={livro} className={CLASSES_CAMPO}>
            {livrosDaVersao.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome}
              </option>
            ))}
          </select>
          <button type="submit" className={classesBotao("secundario")}>
            Abrir o livro
          </button>
        </form>
      </noscript>

      <nav aria-label="Capítulos" className="flex flex-col gap-2">
        <p className={CLASSES_ROTULO}>Capítulo</p>
        <div className="flex flex-wrap gap-2">
          {capitulos.map((c) => (
            <Link
              key={c}
              href={enderecoDoLeitor(versao, livro, c)}
              aria-current={c === capitulo ? "page" : undefined}
              className={classesLink(c === capitulo)}
            >
              {c}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );

  return (
    <LeituraComLateral lateral={lateral}>
      <h2 className="text-[22px] leading-tight">
        {nomeDoLivro(livro)} {capitulo}
      </h2>
      {/* No celular a escolha fica depois do capítulo inteiro: este atalho evita rolar até o fim para trocar de livro. */}
      <a href="#biblia-escolha" className={`${classesBotao("link")} -mt-3 w-fit self-start font-bold lg:hidden`}>
        Escolher livro e capítulo
      </a>
      {versiculoEmFoco !== undefined && unidades !== null && <RolarParaTrecho />}
      {unidades === null ? (
        <p role="status" className="text-tinta-suave">
          Não foi possível carregar este capítulo. Tente de novo em instantes.
        </p>
      ) : (
        <VersiculosDoCapitulo
          unidades={unidades}
          versao={versao}
          livro={livro}
          capitulo={capitulo}
          versiculoEmFoco={versiculoEmFoco}
          versiculoFimEmFoco={versiculoFimEmFoco}
          marcacao={pessoal ? { pessoaId: pessoal.pessoaId } : undefined}
        />
      )}
      <div className="flex justify-between gap-2">
        {anterior !== undefined ? (
          <Link href={enderecoDoLeitor(versao, livro, anterior)} className={classesBotao("secundario")}>
            Capítulo anterior
          </Link>
        ) : (
          <span />
        )}
        {seguinte !== undefined && (
          <Link href={enderecoDoLeitor(versao, livro, seguinte)} className={classesBotao("secundario")}>
            Próximo capítulo
          </Link>
        )}
      </div>
      {atual && <CreditoBiblia atribuicao={atual.atribuicao} links={atual.links} />}
    </LeituraComLateral>
  );
}
