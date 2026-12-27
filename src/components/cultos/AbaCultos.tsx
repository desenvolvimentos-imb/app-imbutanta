// A aba Cultos do ministério (035): cada culto com o que cabe a esta equipe. O primeiro (ou o que veio no endereço) já aparece aberto; os outros
// mostram só o que falta e abrem ao toque (`<details>`, sem JavaScript). Escalas que não são de culto, como ensaios, entram na sua data.
import Link from "next/link";
import { CLASSES_LINHA } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { CartaoEscala } from "@/components/CartaoEscala";
import { DataEmQuadrado } from "@/components/DataEmQuadrado";
import { itensDoCulto, resumoDoCulto, type CultoDoMinisterio, type ItemDoCulto } from "@/lib/cultos/aba";
import type { EscalaResumo } from "@/lib/escalas/consultas";
import { formatarDataPorExtenso, formatarHorario } from "@/lib/escalas/datas";
import type { Ministerio } from "@/lib/ministerios/consultas";
import { comVolta } from "@/lib/navegacao/volta";

const ICONE = { atencao: "relogio", sucesso: "confirmar", discreta: undefined } as const;

function Item({ item }: { item: ItemDoCulto }) {
  const conteudo = (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-bold">{item.titulo}</span>
        {item.apoio && <span className="break-words text-sm text-tinta-suave">{item.apoio}</span>}
      </span>
      <Etiqueta tom={item.situacao.tom} icone={ICONE[item.situacao.tom]} className="shrink-0">{item.situacao.texto}</Etiqueta>
    </>
  );
  return (
    <li data-testid={`item-${item.id}`}>
      {item.href ? (
        <Link href={item.href} className={CLASSES_LINHA}>{conteudo}<Icone nome="seta" tamanho={20} className="text-tinta-suave" /></Link>
      ) : (
        <div className="flex min-h-14 items-center gap-3 px-4 py-3">{conteudo}</div>
      )}
    </li>
  );
}

function Culto({ culto, itens, aberto, ministerioId }: { culto: CultoDoMinisterio; itens: ItemDoCulto[]; aberto: boolean; ministerioId: string }) {
  const resumo = resumoDoCulto(itens, culto.cancelado);
  return (
    <li id={`culto-${culto.ocorrencia_id}`} className={`scroll-mt-4 ${aberto ? "lg:col-span-2" : ""}`} data-testid="culto-do-ministerio">
      <details open={aberto} className="group overflow-hidden rounded-cartao border border-borda bg-superficie">
        <summary className="flex cursor-pointer list-none items-center gap-3.5 p-4 hover:bg-fundo focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-marca [&::-webkit-details-marker]:hidden">
          <DataEmQuadrado data={culto.data} />
          <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <span role="heading" aria-level={3} className="break-words font-titulo text-[17px] font-extrabold leading-snug text-tinta">{culto.titulo}</span>
            <span className="text-[15px] text-tinta-suave">
              {formatarDataPorExtenso(culto.data)}{culto.hora_inicio ? ` · ${formatarHorario(culto.hora_inicio)}` : ""}
            </span>
            {culto.cancelado && <Etiqueta tom="erro" icone="fechar">Culto cancelado</Etiqueta>}
            {resumo && <Etiqueta tom={resumo.tom} icone={ICONE[resumo.tom]} className="group-open:hidden">{resumo.texto}</Etiqueta>}
          </span>
          <Icone nome="seta" tamanho={20} className="rotate-90 text-tinta-suave group-open:-rotate-90" />
        </summary>
        <ul className="flex flex-col divide-y divide-linha-suave border-t border-linha-suave">
          {itens.map((i) => <Item key={i.id} item={i} />)}
          {culto.pode_ver && (
            <li>
              <Link href={comVolta(`/cultos/${culto.ocorrencia_id}`, ministerioId)} className={`${CLASSES_LINHA} font-bold text-marca!`}>Ver a folha do culto</Link>
            </li>
          )}
          {itens.length === 0 && !culto.pode_ver && <li className="px-4 py-3 text-base text-tinta-suave">Nada a fazer neste culto.</li>}
        </ul>
      </details>
    </li>
  );
}

type Props = { ministerio: Ministerio; cultos: CultoDoMinisterio[]; escalas: EscalaResumo[]; gere: boolean; cultoPedido?: string };

export function AbaCultos({ ministerio, cultos, escalas, gere, cultoPedido }: Props) {
  const mostradas = new Set(cultos.flatMap((c) => (c.escala ? [c.escala.id] : [])));
  const aberto = cultos.find((c) => c.ocorrencia_id === cultoPedido) ?? cultos.find((c) => !c.cancelado);
  const lista = [
    ...cultos.map((culto) => ({ quando: `${culto.data} ${culto.hora_inicio ?? ""}`, culto, escala: null })),
    ...escalas.filter((e) => !mostradas.has(e.id)).map((escala) => ({ quando: `${escala.data} ${escala.horario}`, culto: null, escala })),
  ].sort((a, b) => a.quando.localeCompare(b.quando));

  if (lista.length === 0) return <EstadoVazio icone="calendario" titulo="Nenhum culto marcado." texto="Os cultos da agenda das próximas cinco semanas aparecem aqui." />;
  return (
    <ul className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
      {lista.map(({ culto, escala }) =>
        culto ? (
          <Culto key={culto.ocorrencia_id} culto={culto} ministerioId={ministerio.id} aberto={culto === aberto}
                 itens={itensDoCulto(culto, { ministerioId: ministerio.id, serve: ministerio.serve_no_culto, gere })} />
        ) : (
          <CartaoEscala key={escala.id} ministerioId={ministerio.id} escala={escala} />
        ))}
    </ul>
  );
}

export type Ferramenta = { titulo: string; apoio?: string; href: string };

/** O que o ministério usa sem ser de um culto só. Quem monta a lista já deixou de fora o que a pessoa não pode usar. */
export function FerramentasDoMinisterio({ itens }: { itens: Ferramenta[] }) {
  return (
    <section aria-labelledby="titulo-ferramentas" className="flex flex-col gap-3">
      <h2 id="titulo-ferramentas" className="text-[19px] leading-snug">Ferramentas</h2>
      <ul className="flex flex-col divide-y divide-linha-suave overflow-hidden rounded-cartao border border-borda bg-superficie">
        {itens.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className={CLASSES_LINHA}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-bold">{i.titulo}</span>
                {i.apoio && <span className="text-sm text-tinta-suave">{i.apoio}</span>}
              </span>
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
