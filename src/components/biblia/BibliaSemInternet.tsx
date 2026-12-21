"use client";
// BÍBLIA SEM INTERNET (feature 030, T044, FR-024): lê do aparelho os capítulos que esta pessoa já leu (com aceite) e os mostra sem rede. Nada é
// baixado: não há texto além do que a pessoa já abriu. Capítulo pedido que não foi guardado, ou aparelho sem nada guardado, dizem isso com clareza.
// Não confere sessão (offline não dá): o conteúdo é do aparelho e é apagado na saída da conta e na retirada do aceite.
import Link from "next/link";
import { useEffect, useState } from "react";
import { CreditoBiblia } from "@/components/biblia/CreditoBiblia";
import { abrirPessoal, lerCapituloGuardado, listarCapitulosGuardados, type CapituloGuardado } from "@/lib/biblia/armazenamento";
import { nomeDoLivro } from "@/lib/biblia/catalogo";
import { IDENTIDADES_PUBLICADAS } from "@/lib/biblia/publicado";

type Lista = Omit<CapituloGuardado, "unidades">[];
type Estado =
  | { fase: "lendo" }
  | { fase: "pronto"; lista: Lista; pedido: { livro: string; capitulo: number } | null; aberto: CapituloGuardado | null }
  | { fase: "indisponivel" };

export const enderecoDoGuardado = (c: { versao: string; livro: string; capitulo: number }) =>
  `/biblia?${new URLSearchParams({ versao: c.versao, livro: c.livro, capitulo: String(c.capitulo) }).toString()}`;

/** O pedido vem da URL que a pessoa abriu (a versão é opcional: o leitor também abre `?livro=…&capitulo=…`). */
function pedidoDaUrl(): { versao: string | null; livro: string; capitulo: number } | null {
  const q = new URLSearchParams(window.location.search);
  const livro = q.get("livro");
  const capitulo = Number(q.get("capitulo"));
  return livro && Number.isInteger(capitulo) && capitulo > 0 ? { versao: q.get("versao"), livro, capitulo } : null;
}

export function BibliaSemInternet() {
  const [estado, setEstado] = useState<Estado>({ fase: "lendo" });

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const banco = await abrirPessoal();
        const lista = await listarCapitulosGuardados(banco);
        const pedido = pedidoDaUrl();
        // Sem versão no endereço, vale a versão guardada daquele capítulo (a mais recente).
        const versao = pedido ? (pedido.versao ?? lista.find((c) => c.livro === pedido.livro && c.capitulo === pedido.capitulo)?.versao ?? null) : null;
        const aberto = pedido && versao ? await lerCapituloGuardado(banco, versao, pedido.livro, pedido.capitulo) : null;
        if (!cancelado) setEstado({ fase: "pronto", lista, pedido: pedido ? { livro: pedido.livro, capitulo: pedido.capitulo } : null, aberto });
      } catch {
        if (!cancelado) setEstado({ fase: "indisponivel" });
      }
    })();
    return () => {
      cancelado = true;
    };
  }, []);

  if (estado.fase === "lendo") return <p role="status" className="text-tinta-suave">Procurando o que está guardado neste aparelho…</p>;
  if (estado.fase === "indisponivel")
    return (
      <p role="status" className="text-tinta-suave">
        Este aparelho não permite guardar capítulos para ler sem internet. Conecte-se para ler a Bíblia.
      </p>
    );

  const { lista, pedido, aberto } = estado;
  const identidade = aberto ? IDENTIDADES_PUBLICADAS[aberto.versao] : undefined;
  return (
    <>
      <p role="status" className="text-base text-tinta-suave">
        Você está sem internet. Aqui aparecem só os capítulos que você já leu neste aparelho.
      </p>

      {pedido && !aberto && (
        <p role="alert" className="rounded-cartao border border-borda bg-superficie p-3 text-base text-tinta" data-testid="capitulo-nao-guardado">
          {nomeDoLivro(pedido.livro)} {pedido.capitulo} ainda não foi guardado neste aparelho. Conecte-se à internet para lê-lo.
        </p>
      )}

      {aberto && (
        <section aria-label={`${nomeDoLivro(aberto.livro)} ${aberto.capitulo}`} className="flex flex-col gap-3" data-testid="capitulo-guardado">
          <h2 className="text-[22px] leading-tight">
            {nomeDoLivro(aberto.livro)} {aberto.capitulo}
          </h2>
          <ol className="flex flex-col gap-2" aria-label={`${nomeDoLivro(aberto.livro)} ${aberto.capitulo}`}>
            {aberto.unidades.map((u) => (
              <li key={`${u.numero}${u.segmento ?? ""}`} id={`v${u.numero}${u.segmento ?? ""}`}>
                <sup className="mr-1 text-[12px] font-bold text-tinta-suave">
                  {u.numero}
                  {u.segmento ?? ""}
                </sup>
                {u.texto}
              </li>
            ))}
          </ol>
          {identidade && <CreditoBiblia atribuicao={identidade.atribuicao} links={identidade.links} />}
        </section>
      )}

      <section aria-label="Capítulos guardados neste aparelho" className="flex flex-col gap-2" data-testid="capitulos-guardados">
        <h2 className="text-[17px] text-tinta">Capítulos guardados neste aparelho</h2>
        {lista.length === 0 ? (
          <p className="text-base text-tinta-suave">
            Nada guardado ainda. Com internet, abra a Bíblia e aceite o aviso: os capítulos que você ler ficam disponíveis aqui, só neste aparelho.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {lista.map((c) => (
              <li key={`${c.versao}|${c.livro}|${c.capitulo}`}>
                <Link href={enderecoDoGuardado(c)} className="inline-flex min-h-11 items-center rounded-lg border border-borda-controle px-3 text-[15px] font-semibold text-tinta">
                  {nomeDoLivro(c.livro)} {c.capitulo}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
