"use client";
// Escolher as músicas de um culto (033): busca na biblioteca, ordem, tom deste culto, momento e observação.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { salvarMusicasDoCulto } from "@/app/(app)/cultos/acoes-folha";
import { BotaoDeAcao } from "@/components/BotaoDeAcao";
import { BotoesDeOrdem, useFocoNaOrdem } from "@/components/cultos/BotoesDeOrdem";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro } from "@/components/MensagemErro";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
import { dataCurta } from "@/lib/agenda/formatar";
import { moverNaLista, novaChave, type Momento } from "@/lib/cultos/folha";
import { buscarMusicas, LIMITES_MUSICA, MAX_MUSICAS_NO_CULTO, TONS, type Biblioteca, type MusicasDoCulto } from "@/lib/musicas/tipos";

const MOSTRAR = 8;
type Item = { chave: string; musicaId: string; titulo: string; autor: string; tomOriginal: string; tom: string; momentoId: string; observacao: string };

export function EditorMusicasDoCulto({ culto, atuais, biblioteca, momentos, depois }: { culto: string; /** Para onde ir ao salvar. */ depois: string; atuais: MusicasDoCulto; biblioteca: Biblioteca; momentos: Pick<Momento, "id" | "titulo">[] }) {
  const roteador = useRouter();
  const [itens, setItens] = useState<Item[]>(() =>
    atuais.itens.map((m) => ({ chave: m.id, musicaId: m.musica_id, titulo: m.titulo, autor: m.autor, tomOriginal: m.tom_original, tom: m.tom, momentoId: m.momento_id ?? "", observacao: m.observacao })));
  const [busca, setBusca] = useState("");
  const [anuncio, setAnuncio] = useState("");
  const [erro, setErro] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const focar = useFocoNaOrdem(itens);
  const achadas = useMemo(() => buscarMusicas(biblioteca.itens, busca), [biblioteca.itens, busca]);
  const mudar = (chave: string, parte: Partial<Item>) => setItens(itens.map((i) => (i.chave === chave ? { ...i, ...parte } : i)));

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (ocupado) return;
    setErro(undefined);
    setOcupado(true);
    try {
      const r = await salvarMusicasDoCulto({
        culto, versao: atuais.versao,
        itens: itens.map((i) => ({ musica_id: i.musicaId, momento_id: i.momentoId || null, tom: i.tom, observacao: i.observacao.trim() })),
      });
      if (!r.ok) return setErro(r.erro);
      roteador.push(depois);
      roteador.refresh();
    } catch {
      setErro("Sem conexão. Verifique a internet e tente de novo. Nada do que você escolheu foi perdido.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-6">
      <p role="status" className="sr-only">{anuncio}</p>
      <section aria-labelledby="titulo-escolhidas" className="flex flex-col gap-3">
        <h2 id="titulo-escolhidas" className="font-titulo text-xl font-extrabold text-tinta">Neste culto</h2>
        {itens.length === 0 && <p className="text-base text-tinta-suave">Nenhuma música escolhida ainda.</p>}
        <ol className="flex flex-col gap-3" aria-label="Músicas do culto">
          {itens.map((m, i) => (
            <li key={m.chave} className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4" data-testid="musica-do-culto">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 break-words">
                  <span className="font-extrabold">{i + 1}. {m.titulo}</span>
                  {m.autor && <span className="block text-[13px] text-tinta-suave">{m.autor}</span>}
                </p>
                <BotoesDeOrdem
                  chave={m.chave} nome={m.titulo} primeiro={i === 0} ultimo={i === itens.length - 1}
                  aoMover={(passo) => {
                    focar(m.chave, passo === -1 ? "subir" : "descer");
                    setItens(moverNaLista(itens, i, passo));
                    setAnuncio(`${m.titulo} foi para a posição ${i + 1 + passo} de ${itens.length}.`);
                  }}
                  aoRemover={() => {
                    setItens(itens.filter((x) => x.chave !== m.chave));
                    setAnuncio(`${m.titulo} foi removida.`);
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor={`tom-${m.chave}`} className={CLASSES_ROTULO}>Tom</label>
                  <select id={`tom-${m.chave}`} value={m.tom} onChange={(e) => mudar(m.chave, { tom: e.target.value })} className={CLASSES_CAMPO}>
                    <option value="">{m.tomOriginal ? `Original (${m.tomOriginal})` : "Não informado"}</option>
                    {TONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <label htmlFor={`momento-${m.chave}`} className={CLASSES_ROTULO}>Momento</label>
                  <select id={`momento-${m.chave}`} value={m.momentoId} onChange={(e) => mudar(m.chave, { momentoId: e.target.value })} className={CLASSES_CAMPO}>
                    <option value="">Nenhum</option>
                    {momentos.map((x) => <option key={x.id} value={x.id}>{x.titulo}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`obs-${m.chave}`} className={CLASSES_ROTULO}>Observação (opcional)</label>
                <input id={`obs-${m.chave}`} value={m.observacao} maxLength={LIMITES_MUSICA.observacao} onChange={(e) => mudar(m.chave, { observacao: e.target.value })} className={CLASSES_CAMPO} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="titulo-biblioteca" className="flex flex-col gap-3">
        <h2 id="titulo-biblioteca" className="font-titulo text-xl font-extrabold text-tinta">Adicionar da biblioteca</h2>
        {biblioteca.itens.length === 0 ? (
          <p className="text-base text-tinta-suave">A biblioteca ainda está vazia.{biblioteca.cuido ? "" : " Peça a um líder do Louvor para cadastrar as músicas."}</p>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="busca-musica" className={CLASSES_ROTULO}>Buscar por título ou autor</label>
              <input id="busca-musica" type="search" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} className={CLASSES_CAMPO} />
            </div>
            {achadas.length === 0 && <p className="text-base text-tinta-suave">Nenhuma música encontrada.</p>}
            {achadas.length > 0 && (
              <ul className={CLASSES_LINHAS} aria-label="Músicas da biblioteca">
                {achadas.slice(0, MOSTRAR).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0 break-words">
                      <span className="font-bold">{m.titulo}</span>
                      <span className="block text-[13px] text-tinta-suave">{[m.autor, m.tom && `Tom ${m.tom}`, m.ultima ? `Última vez: ${dataCurta(m.ultima)}` : "Ainda não usada"].filter(Boolean).join(" · ")}</span>
                    </span>
                    <button
                      type="button" disabled={itens.length >= MAX_MUSICAS_NO_CULTO} aria-label={`Adicionar: ${m.titulo}`} className={`${classesBotao("secundario")} !w-auto shrink-0`}
                      onClick={() => {
                        setItens([...itens, { chave: novaChave(), musicaId: m.id, titulo: m.titulo, autor: m.autor, tomOriginal: m.tom, tom: "", momentoId: "", observacao: "" }]);
                        setAnuncio(`${m.titulo} foi adicionada.`);
                      }}
                    >
                      Adicionar
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {achadas.length > MOSTRAR && <p className={CLASSES_DICA}>Mostrando {MOSTRAR} de {achadas.length}. Escreva parte do título para achar as outras.</p>}
          </>
        )}
        {biblioteca.cuido && <Link href="/musicas/nova" className={`${classesBotao("link")} inline-flex items-center self-start`}>Cadastrar uma música nova</Link>}
      </section>

      <MensagemErro texto={erro} />
      <BarraDeAcao>
        <BotaoDeAcao type="submit" tamanho="formulario" ocupado={ocupado}>Salvar músicas</BotaoDeAcao>
      </BarraDeAcao>
    </form>
  );
}
