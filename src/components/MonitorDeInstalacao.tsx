"use client";
// Fica no casco do app (feature 025, RF-019 a RF-021): (1) liga a captura dos avisos de instalação do navegador desde o primeiro desenho; (2) confirma a instalação na
// PRIMEIRA abertura pelo ícone, em tela cheia, mostrando uma vez "Pronto! O app está instalado neste aparelho"; (3) quando o navegador avisa que a instalação terminou
// (`appinstalled`), guarda "instalado". Cada confirmação é contada uma única vez por aparelho. Não desenha nada além da mensagem única.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { registrarEventoInstalacao } from "@/app/(app)/instalar/acoes";
import { useDeteccao, useEstadoInstalacao } from "@/components/useInstalacao";
import { assinarCaptura, iniciarCaptura, lerCaptura, lerCapturaNoServidor } from "@/lib/instalacao/captura";
import { gravarEstadoLocal } from "@/lib/instalacao/estado";
import { valoresDoContador } from "@/lib/instalacao/eventos";
import { TEXTOS } from "@/lib/instalacao/mensagens";
import { Icone } from "@/components/base/Icone";

export function MonitorDeInstalacao() {
  const deteccao = useDeteccao();
  const estado = useEstadoInstalacao();
  const captura = useSyncExternalStore(assinarCaptura, lerCaptura, lerCapturaNoServidor);
  const [mensagem, setMensagem] = useState(false);
  const tratou = useRef(false);

  useEffect(() => iniciarCaptura(), []);

  // Primeira abertura em tela cheia neste aparelho.
  useEffect(() => {
    if (!deteccao?.emTelaCheia || estado.confirmacaoVista || tratou.current) return;
    tratou.current = true;
    const contar = !estado.confirmacaoEnviada;
    gravarEstadoLocal({ instalado: true, confirmacaoVista: true, confirmacaoEnviada: true });
    setMensagem(true);
    if (contar) void registrarEventoInstalacao(valoresDoContador(deteccao).sistema, valoresDoContador(deteccao).navegador, "instalacao_confirmada").catch(() => {});
  }, [deteccao, estado.confirmacaoVista, estado.confirmacaoEnviada]);

  // O navegador avisou que a instalação terminou (Chrome no Android): vale já, sem esperar a primeira abertura.
  useEffect(() => {
    if (!captura.instaladoAgora || !deteccao || estado.confirmacaoEnviada) return;
    gravarEstadoLocal({ instalado: true, confirmacaoEnviada: true });
    void registrarEventoInstalacao(valoresDoContador(deteccao).sistema, valoresDoContador(deteccao).navegador, "instalacao_confirmada").catch(() => {});
  }, [captura.instaladoAgora, deteccao, estado.confirmacaoEnviada]);

  // A mensagem some sozinha, mas só depois de tempo de sobra para ler (e dá para fechar antes).
  useEffect(() => {
    if (!mensagem) return;
    const t = setTimeout(() => setMensagem(false), 15000);
    return () => clearTimeout(t);
  }, [mensagem]);

  if (!mensagem) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-24 z-50 flex items-start lg:inset-x-auto lg:right-6 lg:w-96 gap-3 rounded-cartao border border-marca bg-marca p-4 text-na-marca shadow-lg lg:bottom-6">
      <Icone nome="confirmar" tamanho={24} />
      <p className="flex-1 text-base font-bold">{TEXTOS.confirmacaoPronto}</p>
      <button type="button" onClick={() => setMensagem(false)} className="min-h-11 min-w-11 rounded-controle px-2 text-base font-bold underline focus-visible:outline-3 focus-visible:outline-na-marca">
        Fechar
      </button>
    </div>
  );
}
