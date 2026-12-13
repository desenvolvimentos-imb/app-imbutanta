"use client";
// Lista de pessoas compacta (022): tabela a partir de 1024 px e, nas telas menores, uma linha por pessoa (nome e papel) com o botão
// "Ações", que abre a folha de ações. Busca por nome, filtro por papel e "Mostrar mais" valem para TODAS as pessoas (o que a consulta
// já entregou) e vivem só na tela. Quem usa fornece as colunas e as ações com os MESMOS botões de antes, então nomes acessíveis,
// permissões e textos não mudam: esconder uma ação aqui nunca é segurança (o banco decide).
//
// A tabela e a lista compacta ficam as duas no HTML, mas só uma aparece por vez (`hidden`/`lg:hidden`, fora da árvore de
// acessibilidade). Por isso `acoes` recebe um `prefixo` para os ids dos campos não se repetirem entre tabela e folha.
import { useId, useMemo, useState, type ReactNode } from "react";
import { Etiqueta } from "@/components/base/Etiqueta";
import { MensagemErro } from "@/components/MensagemErro";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { classesBotao } from "@/components/estilos-botao";
import { classesCartao } from "@/components/base/Cartao";
import { TabelaDeTrabalho } from "@/components/padroes/TabelaDeTrabalho";
import { buscar, filtrar, paginar, PASSO_TABELA } from "@/lib/pessoas/lista";

export type PessoaDaLista = { id: string; nome: string };
export type ColunaDePessoa<T> = { titulo: string; celula: (p: T) => ReactNode };
export type FiltroDePessoas<T> = { id: string; rotulo: string; criterio: (p: T) => boolean };
export type ContextoDeAcoes = { emFolha: boolean; prefixo: string };

type Props<T extends PessoaDaLista> = {
  /** Nome da lista para leitor de tela (legenda da tabela), ex.: "Participantes". */
  rotulo: string;
  pessoas: T[];
  /** Etiqueta de papel (coluna "Papel" e linha compacta). */
  papel?: (p: T) => ReactNode;
  /** Título da coluna da etiqueta (padrão "Papel"). */
  tituloDaEtiqueta?: string;
  /** Texto de apoio sob o nome (ex.: email). */
  apoio?: (p: T) => ReactNode;
  /** Colunas extras da tabela, entre "Papel" e "Ações" (ex.: Contato). */
  colunas?: ColunaDePessoa<T>[];
  /** As ações da pessoa. Sem esta propriedade, não há coluna nem botão "Ações" (lista só de leitura). */
  acoes?: (p: T, contexto: ContextoDeAcoes) => ReactNode;
  filtros?: FiltroDePessoas<T>[];
  nomeDoFiltro?: string;
  rotuloDaBusca?: string;
  /** Só mostra a busca a partir deste número de pessoas (padrão: sempre). */
  buscaMinima?: number;
  /** Mensagem quando não há ninguém. */
  vazio: string;
  /** Erro da última ação: aparece acima da lista e, com a folha aberta, dentro dela (nunca nos dois ao mesmo tempo). */
  erro?: string;
  /** O erro já é mostrado pela tela (vários grupos na mesma página): aqui ele só aparece dentro da folha. */
  erroSoNaFolha?: boolean;
  passo?: number;
  /** 027 (Equipe): mesmo na tabela, as ações abrem a folha (um botão "Gerenciar") em vez de aparecerem na célula; serve a painéis longos. */
  acoesSempreEmFolha?: boolean;
  /** Filtro já ligado ao abrir (ex.: vindo de um link "Ver essas pessoas"). */
  filtroInicial?: string;
};

const CAMPO =
  "min-h-12 w-full rounded-controle border-2 border-borda-controle bg-superficie px-3.5 text-base text-tinta focus:outline-3 focus:outline-offset-2 focus:outline-marca";

export function ListaDePessoas<T extends PessoaDaLista>({
  rotulo,
  pessoas,
  papel,
  tituloDaEtiqueta = "Papel",
  apoio,
  colunas = [],
  acoes,
  filtros = [],
  nomeDoFiltro = "Filtrar por papel",
  rotuloDaBusca = "Buscar pessoa por nome",
  buscaMinima = 0,
  vazio,
  erro,
  erroSoNaFolha = false,
  passo = PASSO_TABELA,
  acoesSempreEmFolha = false,
  filtroInicial,
}: Props<T>) {
  const idBusca = useId();
  const [termo, setTermo] = useState("");
  const [filtroAtivo, setFiltroAtivo] = useState<string | null>(filtros.some((f) => f.id === filtroInicial) ? (filtroInicial ?? null) : null);
  const [quantidade, setQuantidade] = useState(passo);
  // A folha guarda a pessoa E a lista em que foi aberta: quando o servidor manda lista nova (uma ação deu certo), ela some sozinha.
  const [folha, setFolha] = useState<{ id: string; lista: T[] } | null>(null);
  const daFolha = folha && folha.lista === pessoas ? folha.id : null;
  const setDaFolha = (id: string | null) => setFolha(id ? { id, lista: pessoas } : null);

  const criterio = filtros.find((f) => f.id === filtroAtivo)?.criterio ?? null;
  const resultado = useMemo(() => buscar(filtrar(pessoas, criterio), termo), [pessoas, criterio, termo]);
  const { visiveis, restantes } = paginar(resultado, quantidade);
  const pessoaDaFolha = pessoas.find((p) => p.id === daFolha) ?? null;
  const comAcoes = Boolean(acoes);
  const filtrando = termo.trim() !== "" || filtroAtivo !== null;

  if (pessoas.length === 0) return <p className={`${classesCartao()} text-base text-tinta-suave`}>{vazio}</p>;

  const limpar = () => {
    setTermo("");
    setFiltroAtivo(null);
    setQuantidade(passo);
  };

  return (
    <div className="flex flex-col gap-3">
      {!pessoaDaFolha && !erroSoNaFolha && <MensagemErro texto={erro} />}
      {(pessoas.length >= buscaMinima || filtros.length > 0) && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {pessoas.length >= buscaMinima && (
            <div className="flex-1">
              <label htmlFor={idBusca} className="sr-only">
                {rotuloDaBusca}
              </label>
              <input
                id={idBusca}
                type="search"
                value={termo}
                onChange={(e) => {
                  setTermo(e.target.value);
                  setQuantidade(passo);
                }}
                placeholder={rotuloDaBusca}
                autoComplete="off"
                className={CAMPO}
              />
            </div>
          )}
          {filtros.length > 0 && (
            <div role="group" aria-label={nomeDoFiltro} className="flex flex-wrap gap-2">
              {[{ id: null, rotulo: "Todos" }, ...filtros].map((f) => (
                <button
                  key={f.id ?? "todos"}
                  type="button"
                  aria-pressed={filtroAtivo === f.id}
                  onClick={() => {
                    setFiltroAtivo(f.id);
                    setQuantidade(passo);
                  }}
                  className={`inline-flex min-h-11 items-center rounded-full border-2 px-4 text-[15px] font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${
                    filtroAtivo === f.id ? "border-marca bg-marca text-white" : "border-borda-controle bg-superficie text-tinta hover:bg-marca-clara"
                  }`}
                >
                  {f.rotulo}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <p role="status" className="text-sm text-tinta-suave">
        {resultado.length === 0 ? "Nenhuma pessoa encontrada." : `Mostrando ${visiveis.length} de ${resultado.length} ${resultado.length === 1 ? "pessoa" : "pessoas"}.`}
      </p>

      {resultado.length === 0 ? (
        <div className={`${classesCartao()} flex flex-col items-start gap-3`}>
          <p className="text-base text-tinta-suave">Ninguém corresponde à busca ou ao filtro.</p>
          {filtrando && (
            <button type="button" onClick={limpar} className={classesBotao("secundario")}>
              Limpar busca e filtro
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Tela larga: tabela com cabeçalho fixo e rolagem só dentro dela. */}
          <div className="hidden lg:block">
            <TabelaDeTrabalho rotulo={rotulo}>
              <table className="w-full border-collapse text-left text-base">
                <caption className="sr-only">{rotulo}</caption>
                <thead>
                  <tr className="text-[13px] text-tinta-suave">
                    <th scope="col" className="px-4 py-3 font-bold">Nome</th>
                    {papel && <th scope="col" className="px-4 py-3 font-bold">{tituloDaEtiqueta}</th>}
                    {colunas.map((c) => (
                      <th key={c.titulo} scope="col" className="px-4 py-3 font-bold">{c.titulo}</th>
                    ))}
                    {comAcoes && <th scope="col" className="px-4 py-3 font-bold">Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {visiveis.map((p) => (
                    <tr key={p.id} className="border-t border-linha-suave align-top">
                      <th scope="row" className="px-4 py-3 font-bold">
                        <span className="break-words">{p.nome}</span>
                        {apoio && <span className="block break-all text-sm font-normal text-tinta-suave">{apoio(p)}</span>}
                      </th>
                      {papel && <td className="px-4 py-3">{papel(p)}</td>}
                      {colunas.map((c) => (
                        <td key={c.titulo} className="px-4 py-3">{c.celula(p)}</td>
                      ))}
                      {comAcoes && (
                        <td className="px-4 py-3">
                          {acoesSempreEmFolha ? (
                            <button
                              type="button"
                              onClick={() => setDaFolha(p.id)}
                              aria-label={`Ações de ${p.nome}`}
                              className={`${classesBotao("secundario")} w-auto! min-h-11! px-4!`}
                            >
                              Ações
                            </button>
                          ) : (
                            <div className="flex min-w-48 max-w-72 flex-col gap-2">{acoes!(p, { emFolha: false, prefixo: "t-" })}</div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TabelaDeTrabalho>
          </div>

          {/* Telas pequenas e médias: uma linha por pessoa, com "Ações". */}
          <ul aria-label={rotulo} className="overflow-hidden rounded-cartao border border-borda bg-superficie lg:hidden">
            {visiveis.map((p, i) => (
              <li key={p.id} className={`flex min-h-16 items-center gap-3 px-4 py-2.5 ${i > 0 ? "border-t border-linha-suave" : ""}`}>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <span className="break-words text-base font-bold leading-snug">{p.nome}</span>
                  {apoio && <span className="break-all text-sm text-tinta-suave">{apoio(p)}</span>}
                  {papel && papel(p)}
                </div>
                {comAcoes && (
                  <button
                    type="button"
                    onClick={() => setDaFolha(p.id)}
                    aria-label={`Ações de ${p.nome}`}
                    className={`${classesBotao("secundario")} w-auto! min-h-11! shrink-0 px-4!`}
                  >
                    Ações
                  </button>
                )}
              </li>
            ))}
          </ul>

          {restantes > 0 && (
            <button type="button" onClick={() => setQuantidade((q) => q + passo)} className={`${classesBotao("secundario")} lg:w-auto lg:self-start`}>
              Mostrar mais pessoas
            </button>
          )}
        </>
      )}

      {comAcoes && (
        <FolhaDeAcoes aberta={pessoaDaFolha !== null} titulo={pessoaDaFolha?.nome ?? ""} aoFechar={() => setDaFolha(null)}>
          {pessoaDaFolha && (
            <div className="flex flex-col gap-3">
              <MensagemErro texto={erro} />
              {acoes!(pessoaDaFolha, { emFolha: true, prefixo: "f-" })}
            </div>
          )}
        </FolhaDeAcoes>
      )}
    </div>
  );
}

/** Etiqueta de papel usada nas listas de participantes (líder em destaque, participante discreto). */
export function EtiquetaDePapel({ lider }: { lider: boolean }) {
  return lider ? <Etiqueta icone="confirmar">Líder</Etiqueta> : <Etiqueta tom="discreta">Participante</Etiqueta>;
}
