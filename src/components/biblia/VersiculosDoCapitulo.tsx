"use client";
// OS VERSÍCULOS DO CAPÍTULO, com marcação pessoal (feature 030, T042). Sem `marcacao` (visitante, sem aceite, trava desligada) é só a
// lista de leitura, igual ao que o servidor desenhou. Com `marcacao` (aceite ativo), cada versículo ganha um botão de marcar com
// `aria-pressed`; marcado aparece por forma (estrela preenchida e faixa lateral) e não só por cor. A marcação é só da própria pessoa.
import { useEffect, useState } from "react";
import { Icone } from "@/components/base/Icone";
import { abrirPessoal } from "@/lib/biblia/armazenamento";
import { guardarCapituloLido, lerMarcadas, marcarVersiculo, type Ambiente } from "@/lib/biblia/acoes-pessoais";
import { rpcPorAcoes } from "@/lib/biblia/rpc-por-acoes";
import { sincronizar } from "@/lib/biblia/sincronizacao";
import { nomeDoLivro } from "@/lib/biblia/catalogo";

export type UnidadeDoLeitor = { numero: number; segmento?: string; texto: string };

type Props = {
  unidades: readonly UnidadeDoLeitor[];
  versao: string;
  livro: string;
  capitulo: number;
  versiculoEmFoco?: number;
  versiculoFimEmFoco?: number;
  /** Presente só com aceite ativo. */
  marcacao?: { pessoaId: string };
};

const ambienteDe = async (pessoa: string): Promise<Ambiente> => ({ banco: await abrirPessoal(), rpc: rpcPorAcoes, pessoa, agora: () => Date.now(), novoId: () => crypto.randomUUID() });

export function VersiculosDoCapitulo({ unidades, versao, livro, capitulo, versiculoEmFoco, versiculoFimEmFoco, marcacao }: Props) {
  const pessoa = marcacao?.pessoaId ?? null;
  const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!pessoa) return;
    let cancelado = false;
    (async () => {
      try {
        const a = await ambienteDe(pessoa);
        setMarcadas(new Set(await lerMarcadas(a, { versao, livro, capitulo }))); // o que já está no aparelho aparece na hora
        await sincronizar({ banco: a.banco, rpc: a.rpc, pessoa, aceite: { aceito: true, motivo: "aceito" } });
        if (!cancelado) setMarcadas(new Set(await lerMarcadas(a, { versao, livro, capitulo })));
        // Offline privado (T044): o capítulo lido fica neste aparelho para reabrir sem internet; a tela só avisa se faltar espaço.
        const guardado = await guardarCapituloLido(a, { versao, livro, capitulo }, unidades);
        if (!cancelado && !guardado.ok && guardado.motivo === "quota") setAviso("Não há espaço neste aparelho para guardar este capítulo para ler sem internet.");
        if (guardado.ok) navigator.serviceWorker?.controller?.postMessage({ tipo: "preparar-offline" });
      } catch {
        /* sem armazenamento no aparelho: a leitura segue sem marcas */
      }
    })();
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `unidades` é do servidor e só muda junto com versão/livro/capítulo
  }, [pessoa, versao, livro, capitulo]);

  async function alternar(numero: number) {
    if (!pessoa) return;
    const marcar = !marcadas.has(numero);
    setAviso(null);
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (marcar) novo.add(numero);
      else novo.delete(numero);
      return novo;
    });
    const r = await marcarVersiculo(await ambienteDe(pessoa), { versao, livro, capitulo, versiculo: numero }, marcar);
    if (!r.ok) {
      setMarcadas((atual) => {
        const novo = new Set(atual);
        if (marcar) novo.delete(numero);
        else novo.add(numero);
        return novo;
      });
      setAviso("Não foi possível guardar a marcação neste aparelho agora. Tente de novo.");
    } else if (r.pendentes > 0) {
      setAviso("A marcação está guardada neste aparelho e será enviada quando houver conexão.");
    }
  }

  const vistos = new Set<number>();
  return (
    <>
      <ol className="flex flex-col gap-2" aria-label={`${nomeDoLivro(livro)} ${capitulo}`}>
        {unidades.map((u) => {
          const foco = versiculoEmFoco !== undefined && u.numero >= versiculoEmFoco && u.numero <= (versiculoFimEmFoco ?? versiculoEmFoco);
          const primeira = !vistos.has(u.numero);
          vistos.add(u.numero);
          const marcada = marcadas.has(u.numero);
          return (
            <li
              key={`${u.numero}${u.segmento ?? ""}`}
              id={`v${u.numero}${u.segmento ?? ""}`}
              data-em-foco={foco ? "true" : undefined}
              data-marcado={marcada ? "true" : undefined}
              className={`${foco ? "rounded bg-marca-clara px-1" : ""} ${marcada ? "border-l-4 border-marca pl-2" : ""}`.trim() || undefined}
            >
              {pessoa && primeira && (
                <button
                  type="button"
                  aria-pressed={marcada}
                  aria-label={`Marcar o versículo ${u.numero}`}
                  onClick={() => void alternar(u.numero)}
                  className="mr-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-marca align-middle"
                >
                  <Icone nome="estrela" tamanho={22} className={marcada ? "fill-current" : ""} />
                </button>
              )}
              <sup className="mr-1 text-[12px] font-bold text-tinta-suave">
                {u.numero}
                {u.segmento ?? ""}
              </sup>
              {u.texto}
            </li>
          );
        })}
      </ol>
      {aviso && (
        <p role="status" className="text-[13px] text-tinta-suave">
          {aviso}
        </p>
      )}
    </>
  );
}
