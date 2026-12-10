"use client";
// "Preferências de avisos" (feature 015, RF-024 a RF-028; contracts/rotas-e-telas.md): uma linha por categoria com duas chaves, "No app" e "No aparelho",
// e a escolha do lembrete de escala. Cada mudança é gravada na hora. A chave é um botão com `role="switch"` (estado anunciado, teclado e 44 px).
import { useState, useTransition } from "react";
import { classesCartao } from "@/components/base/Cartao";
import { Opcao } from "@/components/base/Opcao";
import { MensagemErro } from "@/components/MensagemErro";
import { salvarLembreteEscala, salvarPreferencia } from "@/app/(app)/conta/avisos/actions";
import type { LembreteDeEscala, PreferenciasDeAvisos } from "@/lib/avisos/consultas";
import { FRASE_DA_CATEGORIA, NOME_DA_CATEGORIA, type Canal } from "@/lib/avisos/tipos";

function Chave({ rotulo, ligada, desabilitada, descricaoId, aoMudar }: { rotulo: string; ligada: boolean; desabilitada?: boolean; descricaoId?: string; aoMudar: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligada}
      aria-describedby={descricaoId}
      disabled={desabilitada}
      onClick={aoMudar}
      className={`flex min-h-12 flex-1 items-center gap-3 rounded-controle border-2 px-3.5 text-left font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-60 ${
        ligada ? "border-marca bg-marca-clara" : "border-borda-controle bg-superficie"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 ${ligada ? "justify-end bg-marca" : "justify-start bg-borda-controle"}`}
      >
        <span className="size-5 rounded-full bg-white" />
      </span>
      <span>{rotulo}</span>
      <span className="text-sm font-normal text-tinta-suave">{ligada ? "Ligado" : "Desligado"}</span>
    </button>
  );
}

const OPCOES_LEMBRETE: { valor: LembreteDeEscala; rotulo: string }[] = [
  { valor: "vespera", rotulo: "Na véspera" },
  { valor: "tres_dias", rotulo: "Três dias antes (se eu ainda não respondi)" },
  { valor: "ambos", rotulo: "Os dois" },
];

export function PreferenciasDeAvisosForm({ inicial }: { inicial: PreferenciasDeAvisos }) {
  const [prefs, setPrefs] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  function mudar(categoria: string, canal: Canal, ligado: boolean) {
    setErro(null);
    iniciar(async () => {
      const r = await salvarPreferencia(categoria, canal, ligado);
      if (r.ok) setPrefs(r.preferencias);
      else setErro(r.erro);
    });
  }

  function mudarLembrete(valor: LembreteDeEscala) {
    setErro(null);
    const anterior = prefs.lembrete_escala;
    setPrefs((p) => ({ ...p, lembrete_escala: valor }));
    iniciar(async () => {
      const r = await salvarLembreteEscala(valor);
      if (!r.ok) {
        setPrefs((p) => ({ ...p, lembrete_escala: anterior }));
        setErro(r.erro);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <MensagemErro texto={erro ?? undefined} />

      <p className="text-base text-tinta-suave">
        Escolha de quais avisos você quer ser avisado e por onde. &quot;No app&quot; é a lista de avisos aqui dentro; &quot;No aparelho&quot; é o aviso na tela do seu celular, tablet ou computador.
      </p>

      <ul className="flex flex-col gap-4">
        {prefs.categorias.map((c) => {
          const idApp = `dica-app-${c.categoria}`;
          const idAparelho = `dica-aparelho-${c.categoria}`;
          return (
            <li key={c.categoria} className={`${classesCartao()} flex flex-col gap-3`}>
              <div>
                <h2 className="text-[17px] leading-snug">{NOME_DA_CATEGORIA[c.categoria]}</h2>
                <p className="text-[15px] text-tinta-suave">{FRASE_DA_CATEGORIA[c.categoria]}</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Chave rotulo="No app" ligada={c.app} aoMudar={() => mudar(c.categoria, "app", !c.app)} />
                <Chave
                  rotulo="No aparelho"
                  ligada={c.aparelho}
                  desabilitada={!c.app || !prefs.tem_aparelho}
                  descricaoId={!c.app ? idApp : !prefs.tem_aparelho ? idAparelho : undefined}
                  aoMudar={() => mudar(c.categoria, "aparelho", !c.aparelho)}
                />
              </div>
              {!c.app ? (
                <p id={idApp} className="text-sm text-tinta-suave">
                  Ligue &quot;No app&quot; para receber também no aparelho.
                </p>
              ) : !prefs.tem_aparelho ? (
                <p id={idAparelho} className="text-sm text-tinta-suave">
                  Só funciona depois de ativar este ou outro aparelho.
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      <fieldset className={`${classesCartao()} flex flex-col gap-3`} disabled={ocupado}>
        <legend className="mb-1 font-titulo text-[17px] font-extrabold leading-snug text-tinta">Lembrete de escala</legend>
        <p className="text-[15px] text-tinta-suave">Quando você quer ser lembrado das escalas em que está.</p>
        {OPCOES_LEMBRETE.map((o) => (
          <Opcao key={o.valor} tipo="radio" name="lembrete" rotulo={o.rotulo} checked={prefs.lembrete_escala === o.valor} onChange={() => mudarLembrete(o.valor)} />
        ))}
      </fieldset>
    </div>
  );
}
