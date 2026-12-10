"use client";
// Abas da seção (Escalas, Ministérios, Igreja, Estudos) e as ações de criar/gerenciar da área (021). Só aparecem nas telas que são, elas
// mesmas, uma aba; nas telas internas quem orienta é o Voltar do cabeçalho. As abas são um controle segmentado de largura
// igual (máx. 3, sem rolagem lateral); uma área com UMA aba só não mostra controle algum.
//
// Ações (decisão D8): "Novo informativo" e "Novo estudo" flutuam no canto abaixo de 1024 px e viram botão na linha do título a
// partir daí; "Gerenciar" e "Gerenciar trilhas" são link-ação no celular e botão secundário no computador; "Novo ministério" é
// botão primário em qualquer largura. Quem vê o quê continua sendo decidido por `acoesDaArea` (e, de verdade, pelo banco).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use } from "react";
import { BotaoFlutuante } from "@/components/base/BotaoFlutuante";
import { Icone } from "@/components/base/Icone";
import { Segmentado } from "@/components/base/Segmentado";
import { classesBotao } from "@/components/estilos-botao";
import type { Aba, AcaoDaArea, Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { acoesDaArea } from "@/lib/navegacao/menu";
import { contagemDaAba } from "@/lib/navegacao/painel";
import { abasDe, normalizar } from "@/lib/navegacao/rotas";
import { Indicador } from "./Indicador";

function IndicadorDaAba({ aba, pendencias }: { aba: Aba; pendencias: Promise<Pendencias | null> }) {
  return <Indicador quantidade={contagemDaAba(use(pendencias), aba)} className="" />;
}

const ROTULO_DA_AREA = { escalas: "Escalas", ministerios: "Ministérios", igreja: "Igreja", estudos: "Estudos" } as const;

/** "Novo …" é a ação principal da área; as demais ("Gerenciar", "Gerenciar trilhas") são secundárias. */
const ehPrincipal = (a: AcaoDaArea) => a.flutuante === true || a.rotulo.startsWith("Novo");

export function AbasDeSecao({ contexto, pendencias }: { contexto: Contexto; pendencias: Promise<Pendencias | null> }) {
  const caminho = normalizar(usePathname());
  const achou = abasDe(caminho);
  if (!achou) return null;
  const rotuloDaArea = ROTULO_DA_AREA[achou.area];
  // 024: nas áreas com ações por aba (Igreja), só as da aba em que a pessoa está.
  const acoes = acoesDaArea(achou.area, contexto).filter((a) => !a.abas || a.abas.includes(caminho));
  const flutuante = acoes.find((a) => a.flutuante);
  const noCelular = acoes.filter((a) => !a.flutuante);

  return (
    <div className="flex flex-col gap-3 px-4 lg:px-8">
      {/* Computador: o título da tela e as ações na mesma linha (o `<h1>` real é o da página, escondido só visualmente). */}
      <div className="hidden items-center justify-between gap-4 lg:flex">
        <p aria-hidden="true" className="font-titulo text-[32px] font-extrabold leading-tight text-tinta">
          {rotuloDaArea}
        </p>
        {acoes.length > 0 && (
          <ul className="flex flex-wrap items-center gap-3" aria-label={`Ações de ${rotuloDaArea}`}>
            {[...acoes].reverse().map((a) => (
              <li key={a.href}>
                <Link href={a.href} className={`${classesBotao(ehPrincipal(a) ? "primario" : "secundario")} !w-auto gap-2`}>
                  {ehPrincipal(a) && <Icone nome="mais" tamanho={22} />}
                  {a.rotulo}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {achou.abas.length > 1 && (
        <Segmentado
          rotuloDoGrupo={`Abas de ${rotuloDaArea}`}
          className="lg:max-w-xl"
          opcoes={achou.abas.map((aba) => ({
            rotulo: aba.rotulo,
            rotuloCurto: aba.rotuloCurto,
            href: aba.href,
            atual: aba.href === caminho,
            contador: (
              <Suspense fallback={null}>
                <IndicadorDaAba aba={aba} pendencias={pendencias} />
              </Suspense>
            ),
          }))}
        />
      )}

      {/* Celular: o que não flutua vira uma linha de ações logo abaixo das abas. */}
      {noCelular.length > 0 && (
        <ul className="flex flex-wrap items-center gap-3 lg:hidden" aria-label={`Ações de ${rotuloDaArea}`}>
          {noCelular.map((a) => (
            <li key={a.href}>
              <Link href={a.href} className={`${classesBotao(ehPrincipal(a) ? "primario" : "link")} !w-auto gap-2`}>
                {ehPrincipal(a) && <Icone nome="mais" tamanho={22} />}
                {a.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {flutuante && <BotaoFlutuante href={flutuante.href} rotulo={flutuante.rotulo} />}
    </div>
  );
}
