"use client";
// "Preferências de notificações" (feature 015, RF-024 a RF-028; contracts/rotas-e-telas.md): uma escolha por categoria entre três opções (não notificar, só dentro do
// app, dentro do app e notificação no celular) e a escolha do lembrete de escala. Cada mudança é gravada na hora. Por baixo continuam os dois canais do banco
// ("app" e "aparelho"); a tela só impede a combinação sem sentido (aparelho sem app).
import { useState, useTransition } from "react";
import { classesCartao } from "@/components/base/Cartao";
import { Opcao } from "@/components/base/Opcao";
import { MensagemErro } from "@/components/MensagemErro";
import { salvarEscolhaDeCategoria, salvarLembreteEscala } from "@/app/(app)/conta/notificacoes/actions";
import type { LembreteDeEscala, PreferenciasDeNotificacoes } from "@/lib/notificacoes/consultas";
import { FRASE_DA_CATEGORIA, NOME_DA_CATEGORIA, type EscolhaDeNotificacao } from "@/lib/notificacoes/tipos";

const OPCOES_LEMBRETE: { valor: LembreteDeEscala; rotulo: string }[] = [
  { valor: "vespera", rotulo: "Na véspera" },
  { valor: "tres_dias", rotulo: "Três dias antes (se eu ainda não respondi)" },
  { valor: "ambos", rotulo: "Os dois" },
];

export function PreferenciasDeNotificacoesForm({ inicial }: { inicial: PreferenciasDeNotificacoes }) {
  const [prefs, setPrefs] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, iniciar] = useTransition();

  function mudar(categoria: string, escolha: EscolhaDeNotificacao) {
    setErro(null);
    const anterior = prefs;
    // Marca na hora (resposta imediata ao toque); se o servidor recusar, volta ao que estava.
    setPrefs((p) => ({
      ...p,
      categorias: p.categorias.map((c) => (c.categoria === categoria ? { ...c, app: escolha !== "nenhuma", aparelho: escolha === "app_e_celular" } : c)),
    }));
    iniciar(async () => {
      const r = await salvarEscolhaDeCategoria(categoria, escolha);
      if (r.ok) setPrefs(r.preferencias);
      else {
        setPrefs(anterior);
        setErro(r.erro);
      }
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

      <ul className="flex flex-col gap-4">
        {prefs.categorias.map((c) => {
          const idTitulo = `titulo-${c.categoria}`;
          const idSemAparelho = `sem-aparelho-${c.categoria}`;
          const atual: EscolhaDeNotificacao = !c.app ? "nenhuma" : c.aparelho ? "app_e_celular" : "so_app";
          return (
            <li key={c.categoria} className={`${classesCartao()} flex flex-col gap-3`}>
              <div>
                <h2 id={idTitulo} className="text-[17px] leading-snug">{NOME_DA_CATEGORIA[c.categoria]}</h2>
                <p className="text-[15px] text-tinta-suave">{FRASE_DA_CATEGORIA[c.categoria]}</p>
              </div>
              <div role="radiogroup" aria-labelledby={idTitulo} className="flex flex-col gap-2">
                <Opcao tipo="radio" name={`notificacao-${c.categoria}`} rotulo="Não me notificar" checked={atual === "nenhuma"} onChange={() => mudar(c.categoria, "nenhuma")} />
                <Opcao tipo="radio" name={`notificacao-${c.categoria}`} rotulo="Só dentro do app" dica="Aparece no sino" checked={atual === "so_app"} onChange={() => mudar(c.categoria, "so_app")} />
                <Opcao
                  tipo="radio"
                  name={`notificacao-${c.categoria}`}
                  rotulo="Dentro do app e notificação no celular"
                  dica="Aparece no sino e na tela do aparelho"
                  aria-describedby={!prefs.tem_aparelho ? idSemAparelho : undefined}
                  disabled={!prefs.tem_aparelho}
                  checked={atual === "app_e_celular"}
                  onChange={() => mudar(c.categoria, "app_e_celular")}
                />
              </div>
              {!prefs.tem_aparelho ? (
                <p id={idSemAparelho} className="text-sm text-tinta-suave">
                  Para receber notificação no celular, ative primeiro este aparelho, no topo da página.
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
