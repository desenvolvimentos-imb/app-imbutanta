// Limitações da última geração, agrupadas por data: a vaga ou regra e o motivo concreto. "Decisão do
// líder" (Áudio sem ninguém) fica em destaque, com ícone e texto (nunca só cor).
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Icone } from "@/components/base/Icone";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { LimitacaoGravada } from "@/lib/louvor/dados";

export function TabelaLimitacoes({ limitacoes }: { limitacoes: LimitacaoGravada[] }) {
  if (limitacoes.length === 0) {
    return <EstadoVazio icone="confirmar" titulo="Nenhuma limitação: todas as vagas principais foram preenchidas." />;
  }
  const porData = new Map<string, LimitacaoGravada[]>();
  for (const l of limitacoes) porData.set(l.data, [...(porData.get(l.data) ?? []), l]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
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
  );
}
