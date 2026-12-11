"use client";
// "Não é o meu aparelho?" (feature 025, RF-017): a pessoa escolhe o aparelho e o navegador, e o guia troca na hora. Campos nativos: abrem o seletor do próprio sistema.
import { useEffect, useId, useRef } from "react";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { NAVEGADORES_POR_SISTEMA, NOME_DO_NAVEGADOR, type NavegadorDeGuia, type SistemaDeGuia } from "@/lib/instalacao/guias";
import { TEXTOS } from "@/lib/instalacao/mensagens";

export type EscolhaDeAparelho = { sistema: SistemaDeGuia; navegador: NavegadorDeGuia; tablet: boolean };

const APARELHOS = [
  { id: "iphone", rotulo: "iPhone", sistema: "ios", tablet: false },
  { id: "ipad", rotulo: "iPad", sistema: "ios", tablet: true },
  { id: "android", rotulo: "Celular Android", sistema: "android", tablet: false },
  { id: "tablet-android", rotulo: "Tablet Android", sistema: "android", tablet: true },
] as const;

export function SeletorDeAparelho({ escolha, aoEscolher }: { escolha: EscolhaDeAparelho | null; aoEscolher: (e: EscolhaDeAparelho) => void }) {
  const caixa = useRef<HTMLDetailsElement>(null);
  const idAparelho = useId();
  const idNavegador = useId();
  const atual = APARELHOS.find((a) => escolha && a.sistema === escolha.sistema && a.tablet === escolha.tablet)?.id ?? "";
  const sistema = escolha?.sistema ?? null;

  // Abre sozinho quando o app não reconheceu o aparelho (é o caminho principal); depois a pessoa controla, e escolher não fecha.
  useEffect(() => {
    if (caixa.current && !escolha) caixa.current.open = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <details ref={caixa} className="rounded-cartao border border-borda bg-superficie p-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-base font-bold text-marca">{TEXTOS.naoEMeuAparelho}</summary>
      <div className="mt-3 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={idAparelho} className={CLASSES_ROTULO}>
            {TEXTOS.escolhaSistema}
          </label>
          <select
            id={idAparelho}
            className={CLASSES_CAMPO}
            value={atual}
            onChange={(e) => {
              const a = APARELHOS.find((x) => x.id === e.target.value);
              if (!a) return;
              const navegadores = NAVEGADORES_POR_SISTEMA[a.sistema];
              const navegador = escolha && navegadores.includes(escolha.navegador) ? escolha.navegador : navegadores[0];
              aoEscolher({ sistema: a.sistema, navegador, tablet: a.tablet });
            }}
          >
            <option value="" disabled>
              Escolha
            </option>
            {APARELHOS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.rotulo}
              </option>
            ))}
          </select>
        </div>
        {sistema && escolha && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={idNavegador} className={CLASSES_ROTULO}>
              {TEXTOS.escolhaNavegador}
            </label>
            <select id={idNavegador} className={CLASSES_CAMPO} value={escolha.navegador} onChange={(e) => aoEscolher({ ...escolha, navegador: e.target.value as NavegadorDeGuia })}>
              {NAVEGADORES_POR_SISTEMA[sistema].map((n) => (
                <option key={n} value={n}>
                  {NOME_DO_NAVEGADOR[n]}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </details>
  );
}
