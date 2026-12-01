import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TextoRegra } from "@/components/TextoRegra";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarRegras, ministerioTemGeracao } from "@/lib/louvor/dados";
import { lerRegras } from "@/lib/louvor/regras";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Regras do Louvor" };

// Regras do Louvor: SOMENTE LEITURA, em português (a edição é uma funcionalidade futura). Só gestor de
// ministério com regras; os demais recebem "não encontrado".
export default async function PaginaRegras({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirAcesso(`/ministerios/${id}/louvor/regras`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();
  const brutas = await listarRegras(ministerio.id);
  if (!brutas) notFound();
  const regras = lerRegras(brutas);
  const obrigatorias = regras.filter((r) => r.classificacao === "obrigatoria");
  const preferencias = regras.filter((r) => r.classificacao === "preferencia");

  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor`} className="text-base font-medium text-blue-900 underline">
        ← Escalas automáticas
      </Link>
      <h1 className="text-2xl font-bold">Regras do Louvor</h1>
      <p className="text-base text-slate-800">
        São as regras que o gerador segue. As <strong>obrigatórias</strong> nunca são descumpridas pela geração; as{" "}
        <strong>preferências</strong> são buscadas, mas podem ceder, e toda flexibilização é justificada no relatório.
      </p>

      <section aria-labelledby="titulo-obrigatorias" className="flex flex-col gap-3">
        <h2 id="titulo-obrigatorias" className="text-xl font-semibold">Obrigatórias</h2>
        <ul className="flex flex-col gap-3">{obrigatorias.map((r) => <TextoRegra key={r.codigo} regra={r} />)}</ul>
      </section>

      <section aria-labelledby="titulo-preferencias" className="flex flex-col gap-3">
        <h2 id="titulo-preferencias" className="text-xl font-semibold">Preferências</h2>
        <ul className="flex flex-col gap-3">{preferencias.map((r) => <TextoRegra key={r.codigo} regra={r} />)}</ul>
      </section>

      <section aria-labelledby="titulo-por-geracao" className="flex flex-col gap-2">
        <h2 id="titulo-por-geracao" className="text-xl font-semibold">Definidas a cada geração</h2>
        <p className="text-base">
          Os <strong>ministros do mês</strong> informados pelo líder e as <strong>restrições do mês</strong> (pessoa que não pode
          uma função, que só pode em certas datas ou com limite de participações diferente) também são obrigatórios, mas
          valem só para a geração e para o mês informado; nunca são reaproveitados em outros meses.
        </p>
      </section>
    </>
  );
}
