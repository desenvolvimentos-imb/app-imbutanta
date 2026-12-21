"use client";
// "Manter como texto" na visualização do autor (feature 030, T058, FR-014). Lista as referências bíblicas que o app reconhece
// sozinho no texto do aviso; cada uma pode ficar como texto comum para TODOS os leitores, e a decisão pode ser desfeita ("Voltar a
// ligar"). Só quem gere o aviso chega a esta tela; o banco confere de novo. Quem lê o aviso nunca vê esta lista.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alterarReferenciaDoAviso } from "@/app/(app)/avisos/gerenciar/acoes";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { CLASSES_ERRO } from "@/components/estilos-campo";

export type ReferenciaDoAviso = { inicio: number; fim: number; texto: string; mantidaComoTexto: boolean };

export function ReferenciasDoAviso({ avisoId, referencias }: { avisoId: string; referencias: readonly ReferenciaDoAviso[] }) {
  const roteador = useRouter();
  const [pendente, iniciar] = useTransition();
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  if (referencias.length === 0) return null;

  function alterar(r: ReferenciaDoAviso) {
    const chave = `${r.inicio}-${r.fim}`;
    setOcupada(chave);
    setErro(null);
    iniciar(async () => {
      const resultado = await alterarReferenciaDoAviso(avisoId, r.inicio, r.fim, r.mantidaComoTexto ? "voltar_a_ligar" : "manter_como_texto");
      if (!resultado.ok) setErro("Não foi possível guardar essa escolha. Tente de novo.");
      else roteador.refresh();
      setOcupada(null);
    });
  }

  return (
    <section aria-labelledby="titulo-referencias-do-aviso" className="flex flex-col gap-2" data-testid="referencias-do-aviso">
      <h2 id="titulo-referencias-do-aviso" className="text-[17px] text-tinta">
        Referências da Bíblia no texto
      </h2>
      <p className="text-sm text-tinta-suave">
        O app transforma estas referências em links. Se algum trecho não é uma referência, mantenha como texto: ele deixa de ser link para todos os leitores.
      </p>
      <ul className="flex flex-col gap-2">
        {referencias.map((r) => {
          const chave = `${r.inicio}-${r.fim}`;
          return (
            <li key={chave} className="flex flex-wrap items-center justify-between gap-2 rounded-controle border border-borda bg-superficie p-3">
              <span className="min-w-0 break-words text-base text-tinta">
                “{r.texto}” <span className="text-sm text-tinta-suave">{r.mantidaComoTexto ? "— fica como texto" : "— aparece como link"}</span>
              </span>
              <BotaoDeAcao
                variante="secundario"
                ocupado={pendente && ocupada === chave}
                textoOcupado="Guardando"
                aria-label={`${r.mantidaComoTexto ? "Voltar a ligar" : "Manter como texto"}: ${r.texto}`}
                onClick={() => alterar(r)}
              >
                {r.mantidaComoTexto ? "Voltar a ligar" : "Manter como texto"}
              </BotaoDeAcao>
            </li>
          );
        })}
      </ul>
      {erro && (
        <p role="alert" className={CLASSES_ERRO}>
          {erro}
        </p>
      )}
    </section>
  );
}
