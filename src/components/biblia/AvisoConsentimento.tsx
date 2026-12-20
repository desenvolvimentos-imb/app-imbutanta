// AVISO DE FINALIDADE E ACEITE (feature 030, B-02, T064). Aparece ANTES do primeiro uso que guardaria marcação, posição ou versão
// padrão. Sem caixa pré-marcada; os dois botões têm a MESMA variante (peso equivalente). O componente só apresenta e avisa quem o
// chamou: gravar a decisão é da ação de servidor (T065) e o efeito só vale com a trava de `configuracao.ts` liberada (T066).
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { AVISO_DE_FINALIDADE as A } from "@/lib/biblia/aviso";

export type PropsAvisoConsentimento = {
  aoAceitar: () => void | Promise<void>;
  aoRecusar: () => void | Promise<void>;
  /** Desativa os botões enquanto a decisão é gravada. */
  ocupado?: boolean;
};

export function AvisoConsentimento({ aoAceitar, aoRecusar, ocupado = false }: PropsAvisoConsentimento) {
  return (
    <section aria-labelledby="aviso-biblia-titulo" className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta">
      <h2 id="aviso-biblia-titulo" className="text-xl leading-snug">
        {A.titulo}
      </h2>
      {A.finalidade.map((t) => (
        <p key={t}>{t}</p>
      ))}
      <p>{A.quemVe}</p>
      <p>{A.semAceitar}</p>
      <p>
        {A.retirar}{" "}
        <Link href="/meus-dados" className="text-marca underline underline-offset-2">
          Abrir Meus dados
        </Link>
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" disabled={ocupado} onClick={() => void aoAceitar()} className={classesBotao("secundario")}>
          {A.aceitar}
        </button>
        <button type="button" disabled={ocupado} onClick={() => void aoRecusar()} className={classesBotao("secundario")}>
          {A.recusar}
        </button>
      </div>
    </section>
  );
}
