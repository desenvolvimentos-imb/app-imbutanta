import type { Metadata } from "next";
import Link from "next/link";
import { AvisoMeusDados } from "@/components/AvisoMeusDados";
import { BaixarCopia } from "@/components/BaixarCopia";
import { ExcluirConta } from "@/components/ExcluirConta";
import { Pagina } from "@/components/padroes/Pagina";
import { SecaoMeusDados } from "@/components/SecaoMeusDados";
import { exigirAcesso } from "@/lib/auth/sessao";
import { rotaDaSituacao } from "@/lib/auth/permissoes";
import { formatoValido, lerMeusDados } from "@/lib/meus-dados/consultas";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { lerAviso, MSG_CONFIRMADO, textoDoAviso } from "@/lib/meus-dados/mensagens-erro";

export const metadata: Metadata = { title: "Meus dados" };

type Parametros = { aviso?: string; limite?: string; ate?: string; formato?: string; confirmado?: string };

export default async function PaginaMeusDados({ searchParams }: { searchParams: Promise<Parametros> }) {
  const perfil = await exigirAcesso("/meus-dados");
  const parametros = await searchParams;
  // Uma chamada ao banco: a mesma resposta alimenta a tela (e, na rota de download, os arquivos).
  const doc = montarDocumento(await lerMeusDados());

  const aviso = lerAviso(parametros);
  const formatoMarcado = parametros.confirmado === "1" && formatoValido(parametros.formato) ? parametros.formato : null;

  return (
    <Pagina>
      {perfil.situacao !== "aprovado" && (
        <Link href={rotaDaSituacao(perfil.situacao)} className="text-base font-medium text-blue-900 underline">
          Voltar
        </Link>
      )}
      <h1 className="text-2xl font-bold">Meus dados</h1>
      <p className="text-lg">É isto que o app guarda sobre você. Você pode baixar uma cópia.</p>

      {aviso && <AvisoMeusDados tipo="erro" texto={textoDoAviso(aviso)} />}
      {formatoMarcado && !aviso && <AvisoMeusDados tipo="info" texto={MSG_CONFIRMADO} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {doc.secoes.map((s) => (
            <SecaoMeusDados key={s.id} secao={s} />
          ))}
        </div>
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
          <BaixarCopia ultimoDownloadEm={doc.ultimoDownloadEm} formatoMarcado={formatoMarcado} />
          <section aria-labelledby="titulo-excluir" className="flex flex-col gap-3 rounded-lg border border-slate-300 p-4">
            <h2 id="titulo-excluir" className="text-xl font-semibold">
              Apagar meus dados
            </h2>
            <p className="text-base text-slate-800">A exclusão apaga os dados descritos nesta tela.</p>
            <ExcluirConta />
          </section>
        </aside>
      </div>
    </Pagina>
  );
}
