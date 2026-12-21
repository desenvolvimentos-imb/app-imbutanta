"use client";
// "Manter como texto" na prévia do autor do ESTUDO (feature 030, T058, FR-014). Lista, bloco de texto por bloco de texto, as
// referências bíblicas que o app reconhece sozinho; cada uma pode ficar como texto comum para TODOS os leitores, e a decisão pode
// ser desfeita ("Voltar a ligar"). Só quem gere o estudo chega a esta tela; o banco confere de novo. Quem lê nunca vê esta lista.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alterarReferenciaDoEstudo } from "@/app/(app)/estudos/gerenciar/acoes";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { CLASSES_ERRO } from "@/components/estilos-campo";

export type ReferenciaDoBloco = { inicio: number; fim: number; texto: string; mantidaComoTexto: boolean };
export type BlocoComReferencias = { blocoId: string; numero: number; referencias: readonly ReferenciaDoBloco[] };

export function ReferenciasDoEstudo({ estudoId, blocos }: { estudoId: string; blocos: readonly BlocoComReferencias[] }) {
  const roteador = useRouter();
  const [pendente, iniciar] = useTransition();
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const comReferencias = blocos.filter((b) => b.referencias.length > 0);
  if (comReferencias.length === 0) return null;

  function alterar(b: BlocoComReferencias, r: ReferenciaDoBloco) {
    const chave = `${b.blocoId}-${r.inicio}-${r.fim}`;
    setOcupada(chave);
    setErro(null);
    iniciar(async () => {
      const resultado = await alterarReferenciaDoEstudo(estudoId, b.blocoId, r.inicio, r.fim, r.mantidaComoTexto ? "voltar_a_ligar" : "manter_como_texto");
      if (!resultado.ok) setErro("Não foi possível guardar essa escolha. Tente de novo.");
      else roteador.refresh();
      setOcupada(null);
    });
  }

  return (
    <section aria-labelledby="titulo-referencias-do-estudo" className="flex flex-col gap-2" data-testid="referencias-do-estudo">
      <h2 id="titulo-referencias-do-estudo" className="text-[17px] text-tinta">
        Referências da Bíblia nos textos
      </h2>
      <p className="text-sm text-tinta-suave">
        O app transforma estas referências em links. Se algum trecho não é uma referência, mantenha como texto: ele deixa de ser link para todos os leitores.
      </p>
      <ul className="flex flex-col gap-2">
        {comReferencias.flatMap((b) =>
          b.referencias.map((r) => {
            const chave = `${b.blocoId}-${r.inicio}-${r.fim}`;
            return (
              <li key={chave} className="flex flex-wrap items-center justify-between gap-2 rounded-controle border border-borda bg-superficie p-3">
                <span className="min-w-0 break-words text-base text-tinta">
                  <span className="text-sm text-tinta-suave">Bloco {b.numero}: </span>“{r.texto}”{" "}
                  <span className="text-sm text-tinta-suave">{r.mantidaComoTexto ? "— fica como texto" : "— aparece como link"}</span>
                </span>
                <BotaoDeAcao
                  variante="secundario"
                  ocupado={pendente && ocupada === chave}
                  textoOcupado="Guardando"
                  aria-label={`${r.mantidaComoTexto ? "Voltar a ligar" : "Manter como texto"}: ${r.texto}`}
                  onClick={() => alterar(b, r)}
                >
                  {r.mantidaComoTexto ? "Voltar a ligar" : "Manter como texto"}
                </BotaoDeAcao>
              </li>
            );
          }),
        )}
      </ul>
      {erro && (
        <p role="alert" className={CLASSES_ERRO}>
          {erro}
        </p>
      )}
    </section>
  );
}
