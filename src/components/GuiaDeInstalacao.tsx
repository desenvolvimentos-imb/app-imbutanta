"use client";
// A tela "Instalar o app" (feature 025). Abre já na combinação certa; no computador só explica; em dúvida, mostra o guia geral e o seletor.
// A confirmação oficial é a abertura pelo ícone em tela cheia (o `MonitorDeInstalacao` cuida disso): daqui, "Já instalei" só orienta.
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { registrarEventoInstalacao } from "@/app/(app)/instalar/acoes";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemAtencao, MensagemInfo } from "@/components/MensagemErro";
import { PassoDeInstalacao } from "@/components/PassoDeInstalacao";
import { SeletorDeAparelho, type EscolhaDeAparelho } from "@/components/SeletorDeAparelho";
import { useDeteccao, useEstadoInstalacao } from "@/components/useInstalacao";
import { assinarCaptura, lerCaptura, lerCapturaNoServidor, pedirInstalacao } from "@/lib/instalacao/captura";
import { gravarEstadoLocal } from "@/lib/instalacao/estado";
import { valoresDoContador } from "@/lib/instalacao/eventos";
import { deteccaoDaEscolha, guiaPara } from "@/lib/instalacao/guias";
import { TEXTOS } from "@/lib/instalacao/mensagens";

export function GuiaDeInstalacao() {
  const deteccao = useDeteccao();
  const estado = useEstadoInstalacao();
  const captura = useSyncExternalStore(assinarCaptura, lerCaptura, lerCapturaNoServidor);
  const [escolha, setEscolha] = useState<EscolhaDeAparelho | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [recusou, setRecusou] = useState(false);
  const [aceitou, setAceitou] = useState(false);
  const [jaInstalei, setJaInstalei] = useState(false);

  const guia = useMemo(() => {
    if (!deteccao || deteccao.aparelho === "computador") return null;
    return guiaPara(escolha ? deteccaoDaEscolha(escolha.sistema, escolha.navegador, escolha.tablet) : deteccao);
  }, [deteccao, escolha]);

  // "Guia visto": uma vez por visita ao guia, sem esperar resposta e sem mostrar erro (RF-025 a RF-028).
  const contou = useRef(false);
  useEffect(() => {
    if (!deteccao || deteccao.aparelho === "computador" || contou.current) return;
    contou.current = true;
    void registrarEventoInstalacao(valoresDoContador(deteccao).sistema, valoresDoContador(deteccao).navegador, "guia_visto").catch(() => {});
  }, [deteccao]);

  if (!deteccao) return <div aria-busy="true" className="h-40 rounded-cartao border border-borda bg-superficie" />;

  if (deteccao.aparelho === "computador" || !guia) {
    return (
      <section aria-labelledby="titulo-computador" className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
        <h2 id="titulo-computador" className="text-[20px] leading-snug">
          {TEXTOS.computadorTitulo}
        </h2>
        <p className="max-w-prose text-base text-tinta">{TEXTOS.computadorCorpo}</p>
        <Link href="/inicio" className={`${classesBotao("secundario")} sm:!w-auto`}>
          {TEXTOS.voltarAoInicio}
        </Link>
      </section>
    );
  }

  const instalado = estado.instalado || deteccao.emTelaCheia;
  const instaladoAgora = captura.instaladoAgora || aceitou;

  async function instalarAgora() {
    setOcupado(true);
    const r = await pedirInstalacao();
    setOcupado(false);
    if (r === "recusado") setRecusou(true);
    if (r === "aceito") {
      setAceitou(true);
      gravarEstadoLocal({ instalado: true });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-[24px] leading-tight">{guia.titulo}</h2>

      {instaladoAgora ? (
        <MensagemInfo texto={TEXTOS.instaladoAgora} />
      ) : (
        instalado && <MensagemInfo texto={TEXTOS.instaladoNesteAparelho} />
      )}

      {guia.alerta === "nao_reconhecido" && <MensagemAtencao texto={TEXTOS.naoReconhecido} />}
      {guia.alerta === "ios_antigo" && <MensagemAtencao texto={TEXTOS.iosAntigoAlerta} />}
      {guia.alerta === "embutido" && (
        <div className="flex flex-col gap-3">
          <MensagemAtencao texto={TEXTOS.embutidoAlerta} />
          <ol className="flex list-none flex-col gap-3 p-0" aria-label="Como abrir no navegador">
            {guia.passosAntes.map((p, i) => (
              <PassoDeInstalacao key={p.texto} numero={i + 1} passo={p} />
            ))}
          </ol>
          <p className="text-base font-bold text-tinta">Depois, no navegador:</p>
        </div>
      )}

      {guia.podeInstalarComUmToque && captura.podeInstalar && !instaladoAgora && (
        <BotaoDeAcao ocupado={ocupado} textoOcupado="Abrindo..." onClick={instalarAgora} className="sm:!w-auto">
          {TEXTOS.instalarAgora}
        </BotaoDeAcao>
      )}
      {recusou && <MensagemInfo texto="Tudo bem. Se mudar de ideia, siga os passos abaixo." />}

      <ol className="flex list-none flex-col gap-3 p-0" aria-label="Passos para instalar">
        {guia.passos.map((p, i) => (
          <PassoDeInstalacao key={p.texto} numero={guia.alerta === "embutido" ? guia.passosAntes.length + i + 1 : i + 1} passo={p} />
        ))}
      </ol>

      <p className="text-[15px] text-tinta-suave">{TEXTOS.menusVariam}</p>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <BotaoDeAcao variante="secundario" onClick={() => setJaInstalei(true)} className="sm:!w-auto">
          {TEXTOS.jaInstalei}
        </BotaoDeAcao>
        <BotaoDeAcao
          variante="secundario"
          onClick={() => {
            gravarEstadoLocal({ naoQuero: true });
          }}
          className="sm:!w-auto"
        >
          {TEXTOS.naoQueroInstalar}
        </BotaoDeAcao>
      </div>
      {jaInstalei && <MensagemInfo texto={TEXTOS.jaInstaleiOrientacao} />}
      {estado.naoQuero && <MensagemInfo texto="Combinado: o cartão de convite não aparece mais. Este guia continua aqui, em Instalar o app, no menu." />}

      <details className="rounded-cartao border border-borda bg-superficie p-4">
        <summary className="flex min-h-11 cursor-pointer items-center text-base font-bold text-marca">{TEXTOS.naoApareceu}</summary>
        <div className="mt-3 flex flex-col gap-2 text-base text-tinta">
          <p>{TEXTOS.naoApareceuIntro}</p>
          <ul className="list-disc pl-6">
            {guia.causas.map((c) => (
              <li key={c.id}>{c.texto}</li>
            ))}
          </ul>
          <p>{TEXTOS.pedirAjuda}</p>
        </div>
      </details>

      {(guia.comSeletor || escolha) && <SeletorDeAparelho escolha={escolha} aoEscolher={setEscolha} />}
    </div>
  );
}
