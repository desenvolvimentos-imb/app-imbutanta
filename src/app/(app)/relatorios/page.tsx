import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartaoInstalacaoApp } from "@/components/CartaoInstalacaoApp";
import { MensagemErro } from "@/components/MensagemErro";
import { PainelRelatorios } from "@/components/PainelRelatorios";
import { exigirAcesso } from "@/lib/auth/sessao";
import { decide } from "@/lib/navegacao/definicao";
import { listarEscopos, type EscopoPermitido } from "@/lib/relatorios/consultas";
import { TEXTOS } from "@/lib/relatorios/texto";
import { ESCOPO_TODOS } from "@/lib/relatorios/tipos";

export const metadata: Metadata = { title: "Relatórios" };

// Relatórios para a liderança (feature 020). Quem não é administrador nem líder vê a mesma resposta de uma página que não existe (RF-002): `notFound()`, e não um
// redirecionamento. A barreira de verdade é do banco: cada função de relatório confere quem chama de novo. Esta página só lista os escopos que a pessoa pode escolher.
export default async function PaginaRelatorios() {
  const perfil = await exigirAcesso("/relatorios");
  if (!decide({ papel: perfil.papel, lidera: perfil.lidera })) notFound();
  const administrador = perfil.papel === "administrador";

  let ministerios: EscopoPermitido[] = [];
  let falhou = false;
  try {
    ministerios = await listarEscopos(administrador);
  } catch {
    falhou = true;
  }
  const escopos = administrador ? [{ id: ESCOPO_TODOS, nome: "Todos os ministérios" }, ...ministerios] : ministerios;

  return (
    <>
      <h1 className="text-[28px] leading-tight">Relatórios</h1>
      <MensagemErro texto={falhou ? TEXTOS.erroSemNumeros : undefined} />
      {!falhou && escopos.length === 0 ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Não há ministérios para mostrar.</p>
      ) : (
        !falhou && <PainelRelatorios escopos={escopos} />
      )}
      {/* A explicação e os contadores de instalação vêm depois: a tela é para ver os números do ministério. */}
      <p className="max-w-prose text-base text-tinta-suave">
        Números do ministério sobre escalas, respostas, trocas, disponibilidade e estudos. São totais calculados na hora a partir do que já existe no app: não avaliam
        pessoas e não formam ranking.
      </p>
      {/* Guia de instalação (025): contadores anônimos, só para o administrador; fora da planilha e da impressão. */}
      {administrador && <CartaoInstalacaoApp />}
    </>
  );
}
