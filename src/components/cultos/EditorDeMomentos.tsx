"use client";
// A lista de momentos que se edita na folha do culto e nos modelos (032). Nos modelos não há pessoas.
import { useState } from "react";
import { BotoesDeOrdem, useFocoNaOrdem } from "@/components/cultos/BotoesDeOrdem";
import { CampoPessoa } from "@/components/cultos/CampoPessoa";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { LIMITES_FOLHA, MAX_MOMENTOS, moverNaLista, momentoVazio, type MomentoEditavel, type PessoaDaFolha } from "@/lib/cultos/folha";

export function EditorDeMomentos({ momentos, aoMudar, pessoas }: { momentos: MomentoEditavel[]; aoMudar: (m: MomentoEditavel[]) => void; /** Sem a lista, não há responsável (modelos). */ pessoas?: readonly PessoaDaFolha[] }) {
  const [anuncio, setAnuncio] = useState("");
  const focar = useFocoNaOrdem(momentos);
  const mudar = (chave: string, parte: Partial<MomentoEditavel>) => aoMudar(momentos.map((m) => (m.chave === chave ? { ...m, ...parte } : m)));

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="sr-only">{anuncio}</p>
      {momentos.length === 0 && <p className="text-base text-tinta-suave">Nenhum momento ainda.</p>}
      <ol className="flex flex-col gap-3" aria-label="Momentos do culto">
        {momentos.map((m, i) => {
          const nome = m.titulo.trim() || `momento ${i + 1}`;
          return (
            <li key={m.chave} className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4" data-testid="momento-editavel">
              <div className="flex items-center justify-between gap-2">
                <p className="font-extrabold text-tinta">Momento {i + 1}</p>
                <BotoesDeOrdem
                  chave={m.chave} nome={nome} primeiro={i === 0} ultimo={i === momentos.length - 1}
                  aoMover={(passo) => {
                    focar(m.chave, passo === -1 ? "subir" : "descer");
                    aoMudar(moverNaLista(momentos, i, passo));
                    setAnuncio(`${nome} foi para a posição ${i + 1 + passo} de ${momentos.length}.`);
                  }}
                  aoRemover={() => {
                    aoMudar(momentos.filter((x) => x.chave !== m.chave));
                    setAnuncio(`${nome} foi removido.`);
                  }}
                />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor={`titulo-${m.chave}`} className={CLASSES_ROTULO}>Nome</label>
                  <input id={`titulo-${m.chave}`} value={m.titulo} maxLength={LIMITES_FOLHA.titulo} onChange={(e) => mudar(m.chave, { titulo: e.target.value })} className={CLASSES_CAMPO} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor={`duracao-${m.chave}`} className={CLASSES_ROTULO}>Minutos</label>
                  <input id={`duracao-${m.chave}`} value={m.duracao} inputMode="numeric" maxLength={3} onChange={(e) => mudar(m.chave, { duracao: e.target.value.replace(/\D/g, "") })} className={CLASSES_CAMPO} />
                </div>
              </div>
              {pessoas && (
                <CampoPessoa idCampo={`responsavel-${m.chave}`} rotulo="Responsável" pessoas={pessoas} valor={{ id: m.responsavelId, nome: m.responsavelNome }}
                             aoMudar={(v) => mudar(m.chave, { responsavelId: v.id, responsavelNome: v.nome })} />
              )}
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`observacao-${m.chave}`} className={CLASSES_ROTULO}>Observação (opcional)</label>
                <input id={`observacao-${m.chave}`} value={m.observacao} maxLength={LIMITES_FOLHA.observacao} onChange={(e) => mudar(m.chave, { observacao: e.target.value })} className={CLASSES_CAMPO} />
              </div>
            </li>
          );
        })}
      </ol>
      {momentos.length < MAX_MOMENTOS && (
        <button type="button" onClick={() => aoMudar([...momentos, momentoVazio()])} className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}>
          Adicionar momento
        </button>
      )}
    </div>
  );
}
