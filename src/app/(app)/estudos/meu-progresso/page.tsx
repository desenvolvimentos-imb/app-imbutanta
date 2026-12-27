import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { ItemEstudo } from "@/components/ItemEstudo";
import { MensagemErro, MensagemInfo } from "@/components/MensagemErro";
import { Pagina } from "@/components/padroes/Pagina";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";
import { ResumoProgresso } from "@/components/ResumoProgresso";
import { RodapeDaArea } from "@/components/RodapeDaArea";
import { exigirAcesso } from "@/lib/auth/sessao";
import { LIMITE_PADRAO } from "@/lib/estudos/validacao";
import { lerContinuar, lerResumoProgresso, listarMeuProgresso } from "@/lib/progresso/consultas";

export const metadata: Metadata = { title: "Meu progresso" };

// Meu progresso (feature 017, RF-010): os estudos que a pessoa pode ler, primeiro os não concluídos (do mais recente ao mais antigo) e depois os
// concluídos (do concluído mais recentemente ao mais antigo), com "Carregar mais". Pessoal: só ela vê. Não é nota, ranking nem cobrança.
// QUEM pode ler cada estudo é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaMeuProgresso({ searchParams }: { searchParams: Promise<{ limite?: string; alerta?: string }> }) {
  const perfil = await exigirAcesso("/estudos");
  const { limite: limiteTexto, alerta } = await searchParams;
  const pedido = Number.parseInt(limiteTexto ?? "", 10);
  const limite = Number.isFinite(pedido) && pedido >= LIMITE_PADRAO ? Math.min(pedido, 500) : LIMITE_PADRAO;
  const [resumo, pagina, continuar] = await Promise.all([lerResumoProgresso(), listarMeuProgresso(limite), lerContinuar()]);

  const naoConcluidos = pagina.itens.filter((i) => !i.concluido_em);
  const concluidos = pagina.itens.filter((i) => i.concluido_em);

  return (
    <Pagina>
      <h1 className="text-[28px] leading-tight">Meu progresso</h1>
      {alerta === "limpo" && <MensagemInfo texto="Pronto: o seu progresso foi limpo." />}
      {alerta === "erro" && <MensagemErro texto="Não foi possível limpar o seu progresso agora. Tente de novo." />}
      {resumo ? (
        <ResumoProgresso variante="destaque" total={resumo.total} concluidos={resumo.concluidos} continuar={continuar} titulo="Resumo" />
      ) : (
        <MensagemErro texto="Não foi possível carregar o resumo agora." />
      )}

      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="livro"
          titulo="Ainda não há estudos disponíveis para você."
          texto="Quando novos estudos forem publicados, eles aparecem aqui."
        />
      ) : (
        <>
          {naoConcluidos.length > 0 && (
            <section aria-labelledby="titulo-nao-concluidos" className="flex flex-col gap-3">
              <h2 id="titulo-nao-concluidos" className="text-xl text-tinta">
                Não concluídos
              </h2>
              <GradeDeCartoes linhasNoCelular>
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
              <h2 id="titulo-concluidos" className="text-xl text-tinta">
                Concluídos
              </h2>
              <GradeDeCartoes linhasNoCelular>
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
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Carregar mais
        </Link>
      )}

      <Pagina variante="leitura">
        {/* A explicação vem depois do conteúdo: quem chega quer ver o progresso, não ler sobre ele. */}
        <p className="text-base text-tinta-suave">
          Aqui você acompanha os estudos que já leu e retoma de onde parou. Só você vê isto: a liderança vê apenas totais, sem nomes. Não é nota nem
          ranking, e o app nunca marca um estudo por você.
        </p>
        <section aria-labelledby="titulo-limpar" className="flex flex-col gap-2 border-t border-borda pt-4">
          <h2 id="titulo-limpar" className="text-[17px] text-tinta">
            Começar de novo
          </h2>
          <p className="text-base text-tinta-suave">Apaga todas as suas marcas de estudos concluídos. Os estudos continuam disponíveis.</p>
          <Link
            href="/estudos/meu-progresso/limpar"
            className="inline-flex min-h-12 w-fit items-center justify-center rounded-controle border-2 border-erro px-5 text-base font-bold text-erro-texto hover:bg-erro-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
          >
            Limpar meu progresso
          </Link>
        </section>
      </Pagina>
      <RodapeDaArea area="estudos" rota="/estudos/meu-progresso" contexto={{ papel: perfil.papel, lidera: perfil.lidera }} />
    </Pagina>
  );
}
