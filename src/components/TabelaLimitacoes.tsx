// Limitações da última geração, agrupadas por data: a vaga ou regra e o motivo concreto. "Decisão do
// líder" (Áudio sem ninguém) fica em destaque, com ícone e texto (nunca só cor). No celular, um cartão por data; no computador (028),
// uma tabela no envelope dos relatórios, com a data em cada linha.
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { EnvelopeDeTabela } from "@/components/padroes/EnvelopeDeTabela";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { LimitacaoGravada } from "@/lib/louvor/dados";

export function TabelaLimitacoes({ limitacoes }: { limitacoes: LimitacaoGravada[] }) {
  if (limitacoes.length === 0) {
    return <EstadoVazio icone="confirmar" titulo="Nenhuma limitação: todas as vagas principais foram preenchidas." />;
  }
  const porData = new Map<string, LimitacaoGravada[]>();
  for (const l of limitacoes) porData.set(l.data, [...(porData.get(l.data) ?? []), l]);

  const linhas = [...porData.entries()].flatMap(([data, itens]) => itens.map((l, i) => ({ ...l, data, chave: `${data}-${i}` })));
  type Linha = (typeof linhas)[number];

  return (
    <EnvelopeDeTabela
      titulo="Limitações da última geração"
      tituloSoNoComputador
      colunas={[
        { id: "data", rotulo: "Data", largura: "md:w-[22%]", celula: (l: Linha) => formatarDataConsulta(l.data) },
        { id: "vaga", rotulo: "Vaga ou regra", largura: "md:w-[26%]", celula: (l: Linha) => l.vaga ?? "Regra" },
        {
          id: "motivo",
          rotulo: "Motivo",
          celula: (l: Linha) => (
            <>
              {l.gravidade === "decisao_do_lider" && (
                <Etiqueta tom="erro" icone="alerta" className="mb-1">
                  Decisão do líder
                </Etiqueta>
              )}
              <span className="block font-normal">{l.motivo}</span>
            </>
          ),
        },
      ]}
      linhas={linhas}
      chave={(l) => l.chave}
      celular={
        <div className="grid grid-cols-1 gap-4 md:hidden">
          {[...porData.entries()].map(([data, itens]) => (
            <section key={data} aria-labelledby={`limitacoes-${data}`} className={`${classesCartao("padrao")} flex flex-col gap-3`}>
              <h2 id={`limitacoes-${data}`} className="text-lg">{formatarDataConsulta(data)}</h2>
              <ul className="flex flex-col gap-2">
                {itens.map((l, i) => (
                  <li key={i} className={`rounded-controle p-3 text-base ${l.gravidade === "decisao_do_lider" ? "border-2 border-erro bg-erro-fundo text-erro-texto" : "bg-fundo text-tinta"}`}>
                    {l.gravidade === "decisao_do_lider" && (
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Icone nome="alerta" tamanho={20} />
                        Decisão do líder:{" "}
                      </span>
                    )}
                    <strong>{l.vaga ?? "Regra"}:</strong> {l.motivo}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      }
    />
  );
}
