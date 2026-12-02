import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioRegra } from "@/components/FormularioRegra";
import { contextoDeValidacao } from "@/lib/louvor/dados";
import { tituloDaRegra } from "@/lib/louvor/diferencas";
import { carregarRegras } from "../../acesso";

export const metadata: Metadata = { title: "Editar regra do Louvor" };

// Formulário de uma regra da versão em edição. Sem edição aberta, ou com um código que não existe, "não encontrado".
export default async function PaginaEditarRegra({ params }: { params: Promise<{ id: string; codigo: string }> }) {
  const { id, codigo } = await params;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/editar/${codigo}`);
  const regra = conjunto.edicao?.regras.find((r) => r.codigo === codigo);
  if (!conjunto.edicao || !regra || !ministerio.ativo) notFound();
  const contexto = await contextoDeValidacao(ministerio.id);
  if (!contexto) notFound();

  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor/regras`} className="text-base font-medium text-blue-900 underline">
        ← Regras do Louvor
      </Link>
      <h1 className="text-2xl font-bold">{tituloDaRegra(regra)}</h1>
      <p className="text-base text-slate-800">
        Você está alterando a <strong>versão em edição</strong>. Nada muda na geração nem na conferência até você publicar.
      </p>
      <FormularioRegra ministerioId={ministerio.id} regra={regra} funcoes={contexto.funcoes.map((f) => f.nome)} />
    </>
  );
}
