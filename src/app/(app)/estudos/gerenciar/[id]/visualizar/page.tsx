import type { Metadata } from "next";
import Link from "next/link";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { ItemEstudo } from "@/components/ItemEstudo";
import { LeituraEstudo } from "@/components/LeituraEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerEstudoParaGestao } from "@/lib/estudos/consultas";
import { validarId } from "@/lib/estudos/validacao";

export const metadata: Metadata = { title: "Prévia do estudo" };

// Como os leitores veem: o item da lista e a leitura completa, com os MESMOS componentes. Lê pela função de gestão, que
// serve também rascunhos, e nunca publica nada.
export default async function PaginaVisualizarEstudo({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/estudos/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const dados = valido.ok ? await lerEstudoParaGestao(valido.valor) : null;
  if (!dados) return <EstudoIndisponivel />;
  const { estudo, blocos, imagens } = dados;
  const naoPublicado = estudo.situacao !== "publicado";

  return (
    <section className="flex flex-col gap-6">
      <p role="status" className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950" data-testid="faixa-previa">
        {naoPublicado ? "Prévia: os leitores ainda não veem este estudo." : "Prévia: é assim que os leitores veem este estudo."}
      </p>
      <Link
        href={`/estudos/gerenciar/${estudo.id}`}
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Voltar a editar
      </Link>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Na lista</h2>
        <ItemEstudo item={estudo} visualizacao />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Aberto</h2>
        <LeituraEstudo estudo={estudo} blocos={blocos} imagens={imagens} />
      </div>
    </section>
  );
}
