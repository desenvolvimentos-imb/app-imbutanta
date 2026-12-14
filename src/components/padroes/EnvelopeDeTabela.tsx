// Envelope de tabela (028, História 11): o mesmo envelope para toda tabela dos relatórios e do Resultado do mês. No computador (≥ 768 px): uma moldura com o
// TÍTULO DENTRO, cabeçalho único (`bg-cabecalho-tabela`), primeira coluna como `th scope="row"`, números à direita com `tabular-nums` e larguras pelo
// `<colgroup>`; a tabela é uma `TabelaDeTrabalho`. No celular: a lista de cartões `<dl>` de sempre (ou a lista própria que a tela passar em `celular`).
// Na impressão: a tabela de sempre, sem moldura. Regra do padrão: toda classe que muda a aparência é `md:`/`lg:` ou `print:`, então o celular e a impressão
// não mudam. As duas versões ficam no HTML, mas só uma aparece por vez (a outra fica `display: none`, então o leitor de tela lê uma só).
import type { ReactNode } from "react";
import { TabelaDeTrabalho } from "@/components/padroes/TabelaDeTrabalho";

export type ColunaDoEnvelope<T> = {
  id: string;
  rotulo: string;
  /** Número: alinhado à direita, com algarismos de mesma largura. */
  numerica?: boolean;
  /** Classes da coluna no `<colgroup>` (ex.: `md:w-40`). A primeira coluna tem uma largura padrão quando há 3 colunas ou mais. */
  largura?: string;
  celula: (linha: T) => ReactNode;
};

export type PropsDoEnvelope<T> = {
  titulo: string;
  /** Nome da tabela e da lista do celular para leitor de tela; por padrão, o título. */
  legenda?: string;
  colunas: readonly ColunaDoEnvelope<T>[];
  linhas: readonly T[];
  chave: (linha: T) => string;
  /** Mensagem quando não há linhas (no lugar da tabela). */
  vazio?: ReactNode;
  /** Texto ou controles entre o título e a tabela (dentro da moldura no computador). */
  intro?: ReactNode;
  /** Lista própria do celular no lugar dos cartões `<dl>`: quem passa leva `md:hidden` (e `print:hidden`, se for o caso) na própria raiz. */
  celular?: ReactNode;
  /** O título só aparece no computador (no celular segue só para leitor de tela): para telas que nunca tiveram título visível. */
  tituloSoNoComputador?: boolean;
  /** Nível do título: 2 (padrão) ou 3, quando o envelope está dentro de outra seção. */
  nivel?: 2 | 3;
  idDoTitulo?: string;
  classeDoTitulo?: string;
  testId?: string;
  className?: string;
};

/** A moldura do envelope no computador; as telas que não são tabela (a conferência do mês) usam a mesma. */
export const MOLDURA_DO_ENVELOPE = "md:overflow-hidden md:rounded-destaque md:border md:border-borda md:bg-superficie";

const CABECALHO = "px-3 py-2 font-bold md:px-4 md:py-3 print:px-3 print:py-2";
const CELULA = "px-3 py-2.5 md:px-4 md:py-3 print:px-3 print:py-2.5";
// Número: à direita só na tela; na impressão a tabela é a de sempre (alinhada à esquerda, algarismos normais).
const NUMERO_NA_TELA = "text-right tabular-nums print:text-left print:normal-nums";
const TITULO_PADRAO = "font-titulo text-[21px] leading-snug";
const SEM_BORDA_NA_IMPRESSAO = "print:max-h-none print:overflow-visible print:rounded-none print:border-0";

const idDe = (titulo: string) =>
  `envelope-${titulo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

export function EnvelopeDeTabela<T>({
  titulo,
  legenda = titulo,
  colunas,
  linhas,
  chave,
  vazio,
  intro,
  celular,
  tituloSoNoComputador = false,
  nivel = 2,
  idDoTitulo,
  classeDoTitulo = TITULO_PADRAO,
  testId,
  className = "",
}: PropsDoEnvelope<T>) {
  const id = idDoTitulo ?? idDe(titulo);
  const Titulo = nivel === 3 ? "h3" : "h2";
  const visivelNoCelular = tituloSoNoComputador ? "sr-only md:not-sr-only print:not-sr-only" : "";
  const vazioNaMoldura =
    "rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave md:rounded-none md:border-0 md:px-4 md:pb-4 md:pt-0 print:rounded-cartao print:border print:p-4";

  return (
    <section
      aria-labelledby={id}
      data-testid={testId}
      className={`min-w-0 flex flex-col gap-3 ${MOLDURA_DO_ENVELOPE} md:gap-0 print:gap-3 print:overflow-visible print:rounded-none print:border-0 print:break-inside-avoid-page ${className}`.trim()}
    >
      <Titulo id={id} className={`${classeDoTitulo} ${visivelNoCelular} md:px-4 md:pb-3 md:pt-4 print:p-0`.replace(/\s+/g, " ").trim()}>
        {titulo}
      </Titulo>
      {intro && <div className="flex flex-col gap-3 md:px-4 md:pb-3 print:p-0">{intro}</div>}
      {linhas.length === 0 ? (
        vazio ? <p className={vazioNaMoldura}>{vazio}</p> : null
      ) : (
        <>
          {celular ?? (
            <ul aria-label={legenda} className="flex flex-col gap-3 md:hidden print:hidden">
              {linhas.map((l) => (
                <li key={chave(l)} className="rounded-cartao border border-borda bg-superficie p-4">
                  <dl className="flex flex-col gap-1">
                    {colunas.map((c, i) => (
                      <div key={c.id} className={i === 0 ? "" : "flex flex-wrap gap-x-2"}>
                        <dt className={i === 0 ? "sr-only" : "text-sm font-bold text-tinta-suave"}>{c.rotulo}</dt>
                        <dd className={i === 0 ? "break-words text-lg font-bold text-tinta" : "text-base text-tinta"}>{c.celula(l)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )}
          <TabelaDeTrabalho rotulo={legenda === titulo ? `${titulo} (tabela)` : legenda} className={`hidden md:block md:rounded-none md:border-0 print:block ${SEM_BORDA_NA_IMPRESSAO}`}>
            <table className="w-full border-collapse text-left text-base">
              <caption className="sr-only">{legenda}</caption>
              <colgroup>
                {colunas.map((c, i) => (
                  <col key={c.id} className={c.largura ?? (i === 0 && colunas.length >= 3 ? "md:w-[34%] print:w-auto" : undefined)} />
                ))}
              </colgroup>
              <thead>
                <tr className="border-b border-borda bg-cabecalho-tabela text-[13px] text-tinta-suave">
                  {colunas.map((c) => (
                    <th key={c.id} scope="col" className={`${CABECALHO} ${c.numerica ? NUMERO_NA_TELA : "text-left"}`}>
                      {c.rotulo}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={chave(l)} className="border-b border-linha-suave align-top md:last:border-b-0 print:break-inside-avoid print:last:border-b">
                    {colunas.map((c, i) =>
                      i === 0 ? (
                        <th key={c.id} scope="row" className={`${CELULA} break-words text-left font-bold text-tinta`}>
                          {c.celula(l)}
                        </th>
                      ) : (
                        <td key={c.id} className={`${CELULA} ${c.numerica ? NUMERO_NA_TELA : ""}`.trim()}>
                          {c.celula(l)}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TabelaDeTrabalho>
        </>
      )}
    </section>
  );
}
