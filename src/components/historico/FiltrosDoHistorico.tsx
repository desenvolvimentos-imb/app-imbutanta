// Os filtros do histórico (029). Um formulário comum (método GET): funciona sem script e mantém o filtro na barra de endereço. No computador ficam fixos ao
// lado; no celular abrem numa folha por um botão ("Filtros", com o número de filtros ativos).
"use client";
import { useState } from "react";
import Link from "next/link";
import { FolhaDeAcoes } from "@/components/base/FolhaDeAcoes";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { classesBotao } from "@/components/estilos-botao";
import { ACOES_DO_FILTRO, AREAS } from "@/lib/historico/rotulos";
import type { FiltroDoHistorico, OpcoesDoHistorico } from "@/lib/historico/tipos";

function Selecao({ id, nome, rotulo, valor, children }: { id: string; nome: string; rotulo: string; valor?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={CLASSES_ROTULO}>{rotulo}</label>
      <select id={id} name={nome} defaultValue={valor ?? ""} className={CLASSES_CAMPO}>
        <option value="">Todos</option>
        {children}
      </select>
    </div>
  );
}

function Campos({ filtro, opcoes, sufixo }: { filtro: FiltroDoHistorico; opcoes: OpcoesDoHistorico; sufixo: string }) {
  const id = (n: string) => `${n}-${sufixo}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id("texto")} className={CLASSES_ROTULO}>Texto do item</label>
        <input id={id("texto")} name="texto" type="search" maxLength={80} defaultValue={filtro.texto ?? ""} placeholder="Ex.: Romanos 8" className={CLASSES_CAMPO} />
      </div>
      <Selecao id={id("autor")} nome="autor" rotulo="Pessoa" valor={filtro.autor}>
        {opcoes.tem_sistema && <option value="sistema">Sistema</option>}
        {opcoes.autores.map((a) => (
          <option key={a.id} value={a.id}>{a.nome}</option>
        ))}
      </Selecao>
      <Selecao id={id("area")} nome="area" rotulo="Área" valor={filtro.area}>
        {Object.entries(AREAS).filter(([k]) => opcoes.areas.includes(k)).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </Selecao>
      <Selecao id={id("acao")} nome="acao" rotulo="Ação" valor={filtro.acao}>
        {Object.entries(ACOES_DO_FILTRO).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </Selecao>
      <Selecao id={id("ministerio")} nome="ministerio" rotulo="Ministério" valor={filtro.ministerio}>
        {opcoes.ministerios.map((m) => (
          <option key={m.id} value={m.id}>{m.nome}</option>
        ))}
      </Selecao>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("de")} className={CLASSES_ROTULO}>De</label>
          <input id={id("de")} name="de" type="date" defaultValue={filtro.de ?? ""} className={CLASSES_CAMPO} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("ate")} className={CLASSES_ROTULO}>Até</label>
          <input id={id("ate")} name="ate" type="date" defaultValue={filtro.ate ?? ""} className={CLASSES_CAMPO} />
        </div>
      </div>
      {filtro.item_tipo && <input type="hidden" name="item_tipo" value={filtro.item_tipo} />}
      {filtro.item_id && <input type="hidden" name="item_id" value={filtro.item_id} />}
      <div className="flex flex-col gap-2">
        <button type="submit" className={classesBotao("primario")}>Filtrar</button>
        <Link href="/historico" className={classesBotao("link")}>Limpar filtros</Link>
      </div>
    </div>
  );
}

export function FiltrosDoHistorico({ filtro, opcoes, ativos }: { filtro: FiltroDoHistorico; opcoes: OpcoesDoHistorico; ativos: number }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <div className="md:hidden">
        <button type="button" onClick={() => setAberta(true)} className={classesBotao("secundario")} aria-haspopup="dialog">
          Filtros{ativos > 0 ? ` (${ativos})` : ""}
        </button>
        <FolhaDeAcoes aberta={aberta} titulo="Filtros do histórico" aoFechar={() => setAberta(false)}>
          <form method="get" action="/historico" className="overflow-y-auto">
            <Campos filtro={filtro} opcoes={opcoes} sufixo="folha" />
          </form>
        </FolhaDeAcoes>
      </div>
      <form method="get" action="/historico" aria-label="Filtros do histórico" className="hidden md:sticky md:top-4 md:block md:self-start">
        <Campos filtro={filtro} opcoes={opcoes} sufixo="fixo" />
      </form>
    </>
  );
}
