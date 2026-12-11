"use client";
// Controle "Lista | Mês" (024, RF-005). SEM `matchMedia`: as duas visões vêm prontas do servidor e o CSS decide qual aparece enquanto a pessoa não
// escolheu (Lista no celular, Mês a partir de 1024 px). A escolha fica no `localStorage` do aparelho e passa a valer sobre o padrão.
import { useEffect, useState, type ReactNode } from "react";
import { gravarVisao, lerVisao, type Visao } from "@/lib/agenda/visao";

type Estado = Visao | "auto";

export function AlternadorDeVisao({ lista, mes }: { lista: ReactNode; mes: ReactNode }) {
  const [visao, setVisao] = useState<Estado>("auto");
  useEffect(() => {
    const salva = lerVisao();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o armazenamento do aparelho só existe no cliente
    if (salva) setVisao(salva);
  }, []);
  const escolher = (v: Visao) => {
    setVisao(v);
    gravarVisao(v);
  };
  const botao = (v: Visao, rotulo: string, ativoNoPadrao: string) => (
    <button
      type="button"
      onClick={() => escolher(v)}
      aria-pressed={visao === v}
      data-visao-botao={v}
      className={`min-h-11 flex-1 rounded-[11px] px-4 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca sm:flex-none sm:px-6 ${
        visao === v ? "bg-superficie font-extrabold text-marca shadow-seletor" : visao === "auto" ? `font-bold text-tinta-suave ${ativoNoPadrao}` : "font-bold text-tinta-suave hover:bg-superficie/60"
      }`}
    >
      {rotulo}
    </button>
  );
  return (
    <div data-visao={visao} className="flex flex-col gap-4">
      <div role="group" aria-label="Forma de ver a agenda" className="flex gap-1 rounded-controle bg-trilho p-1 sm:self-start">
        {/* Enquanto nada foi escolhido, o botão da visão que o CSS mostra no momento fica em destaque (forma, não só cor). */}
        {botao("lista", "Lista", "max-lg:bg-superficie max-lg:font-extrabold max-lg:text-marca max-lg:shadow-seletor")}
        {botao("mes", "Mês", "lg:bg-superficie lg:font-extrabold lg:text-marca lg:shadow-seletor")}
      </div>
      <div>
        <div className={visao === "mes" ? "hidden" : visao === "lista" ? "block" : "block lg:hidden"} data-testid="visao-lista">
          {lista}
        </div>
        <div className={visao === "lista" ? "hidden" : visao === "mes" ? "block" : "hidden lg:block"} data-testid="visao-mes">
          {mes}
        </div>
      </div>
    </div>
  );
}
