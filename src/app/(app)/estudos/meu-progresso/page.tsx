import type { Metadata } from "next";
import Link from "next/link";
import { ItemEstudo } from "@/components/ItemEstudo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { Pagina } from "@/components/padroes/Pagina";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { ResumoProgresso } from "@/components/ResumoProgresso";
import { exigirAcesso } from "@/lib/auth/sessao";
import { LIMITE_PADRAO } from "@/lib/estudos/validacao";
import { lerContinuar, lerResumoProgresso, listarMeuProgresso } from "@/lib/progresso/consultas";

export const metadata: Metadata = { title: "Meu progresso" };

// Meu progresso (feature 017, RF-010): os estudos que a pessoa pode ler, primeiro os não concluídos (do mais recente ao mais antigo) e depois os
// concluídos (do concluído mais recentemente ao mais antigo), com "Carregar mais". Pessoal: só ela vê. Não é nota, ranking nem cobrança.
// QUEM pode ler cada estudo é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaMeuProgresso({ searchParams }: { searchParams: Promise<{ limite?: string; aviso?: string }> }) {
  await exigirAcesso("/estudos");
  const { limite: limiteTexto, aviso } = await searchParams;
  const pedido = Number.parseInt(limiteTexto ?? "", 10);
  const limite = Number.isFinite(pedido) && pedido >= LIMITE_PADRAO ? Math.min(pedido, 500) : LIMITE_PADRAO;
  const [resumo, pagina, continuar] = await Promise.all([lerResumoProgresso(), listarMeuProgresso(limite), lerContinuar()]);

  const naoConcluidos = pagina.itens.filter((i) => !i.concluido_em);
  const concluidos = pagina.itens.filter((i) => i.concluido_em);

  return (
    <Pagina>
      <h1 className="text-2xl font-bold">Meu progresso</h1>
      <Pagina variante="leitura">
        <p className="text-base text-slate-800">
          Aqui você acompanha os estudos que já leu e retoma de onde parou. Só você vê isto: a liderança vê apenas totais, sem nomes. Não é nota nem
          ranking, e o app nunca marca um estudo por você.
        </p>
      </Pagina>
      {aviso === "limpo" && <MensagemInfo texto="Pronto: o seu progresso foi limpo." />}
      {aviso === "erro" && <MensagemErro texto="Não foi possível limpar o seu progresso agora. Tente de novo." />}
      {resumo ? (
        <ResumoProgresso total={resumo.total} concluidos={resumo.concluidos} continuar={continuar} titulo="Resumo" />
      ) : (
        <MensagemErro texto="Não foi possível carregar o resumo agora." />
      )}

      {pagina.itens.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">
          Ainda não há estudos disponíveis para você. Quando novos estudos forem publicados, eles aparecem aqui.
        </p>
      ) : (
        <>
          {naoConcluidos.length > 0 && (
            <section aria-labelledby="titulo-nao-concluidos" className="flex flex-col gap-3">
              <h2 id="titulo-nao-concluidos" className="text-xl font-semibold text-slate-900">
                Não concluídos
              </h2>
              <GradeDeCartoes>
                {naoConcluidos.map((item) => (
                  <li key={item.id}>
                    <ItemEstudo item={item} />
                  </li>
                ))}
              </GradeDeCartoes>
            </section>
          )}
          {concluidos.length > 0 && (
            <section aria-labelledby="titulo-concluidos" className="flex flex-col gap-3">
              <h2 id="titulo-concluidos" className="text-xl font-semibold text-slate-900">
                Concluídos
              </h2>
              <GradeDeCartoes>
                {concluidos.map((item) => (
                  <li key={item.id}>
                    <ItemEstudo item={item} dataConclusao />
                  </li>
                ))}
              </GradeDeCartoes>
            </section>
          )}
        </>
      )}
      {pagina.temMais && (
        <Link
          href={`/estudos/meu-progresso?limite=${limite + LIMITE_PADRAO}`}
          scroll={false}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Carregar mais
        </Link>
      )}

      <Pagina variante="leitura">
        <section aria-labelledby="titulo-limpar" className="flex flex-col gap-2 border-t border-slate-300 pt-4">
          <h2 id="titulo-limpar" className="text-lg font-semibold text-slate-900">
            Começar de novo
          </h2>
          <p className="text-base text-slate-800">Apaga todas as suas marcas de estudos concluídos. Os estudos continuam disponíveis.</p>
          <Link
            href="/estudos/meu-progresso/limpar"
            className="inline-flex min-h-12 w-fit items-center justify-center rounded-lg border-2 border-red-800 px-4 text-base font-semibold text-red-900 hover:bg-red-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
          >
            Limpar meu progresso
          </Link>
        </section>
      </Pagina>
    </Pagina>
  );
}
