"use client";
// Os filtros do relatório (feature 020): escopo (ministério ou "Todos os ministérios") e período, como campos acessíveis com rótulo. Quem decide a validade do
// período é `periodo.ts`; a mensagem do limite de 12 meses aparece aqui, junto dos campos.
import { PERIODOS } from "@/lib/relatorios/periodo";
import type { Escolha } from "@/lib/relatorios/escolha";

export type OpcaoDeEscopo = { id: string; nome: string };

const CAMPO = "min-h-12 w-full rounded-lg border-2 border-slate-500 bg-white px-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

export function FiltrosRelatorio({
  escolha,
  escopos,
  erroPeriodo,
  aoMudar,
}: {
  escolha: Escolha;
  escopos: OpcaoDeEscopo[];
  erroPeriodo?: string;
  aoMudar: (nova: Escolha) => void;
}) {
  const personalizado = escolha.periodo === "personalizado";
  return (
    <form role="search" aria-label="Filtros do relatório" className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end" onSubmit={(e) => e.preventDefault()}>
      <div className="flex min-w-0 flex-col gap-1 md:w-80">
        <label htmlFor="filtro-escopo" className="text-base font-semibold">
          Ministério
        </label>
        <select id="filtro-escopo" value={escolha.escopo} onChange={(e) => aoMudar({ ...escolha, escopo: e.target.value })} className={CAMPO}>
          {escopos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </div>
      <div className="flex min-w-0 flex-col gap-1 md:w-64">
        <label htmlFor="filtro-periodo" className="text-base font-semibold">
          Período
        </label>
        <select id="filtro-periodo" value={escolha.periodo} onChange={(e) => aoMudar({ ...escolha, periodo: e.target.value })} className={CAMPO}>
          {PERIODOS.map((p) => (
            <option key={p.chave} value={p.chave}>
              {p.rotulo}
            </option>
          ))}
        </select>
      </div>
      {personalizado && (
        <>
          <div className="flex min-w-0 flex-col gap-1 md:w-48">
            <label htmlFor="filtro-de" className="text-base font-semibold">
              De
            </label>
            <input id="filtro-de" type="date" value={escolha.de} onChange={(e) => aoMudar({ ...escolha, de: e.target.value })} className={CAMPO} aria-describedby={erroPeriodo ? "erro-periodo" : undefined} />
          </div>
          <div className="flex min-w-0 flex-col gap-1 md:w-48">
            <label htmlFor="filtro-ate" className="text-base font-semibold">
              Até
            </label>
            <input id="filtro-ate" type="date" value={escolha.ate} onChange={(e) => aoMudar({ ...escolha, ate: e.target.value })} className={CAMPO} aria-describedby={erroPeriodo ? "erro-periodo" : undefined} />
          </div>
          <p className="w-full text-sm text-slate-700">O período personalizado pode ter no máximo 12 meses.</p>
        </>
      )}
      {erroPeriodo && (
        <p id="erro-periodo" role="alert" className="w-full rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">
          {erroPeriodo}
        </p>
      )}
    </form>
  );
}
