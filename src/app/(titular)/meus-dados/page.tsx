import type { Metadata } from "next";
import Link from "next/link";
import { AcoesBibliaMeusDados } from "@/components/biblia/AcoesBibliaMeusDados";
import { AlertaMeusDados } from "@/components/AlertaMeusDados";
import { BaixarCopia } from "@/components/BaixarCopia";
import { classesCartao } from "@/components/base/Cartao";
import { ExcluirConta } from "@/components/ExcluirConta";
import { Pagina } from "@/components/padroes/Pagina";
import { SecaoMeusDados } from "@/components/SecaoMeusDados";
import { exigirAcesso } from "@/lib/auth/sessao";
import { rotaDaSituacao } from "@/lib/auth/permissoes";
import { formatoValido, lerMeusDados } from "@/lib/meus-dados/consultas";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { lerAlerta, MSG_CONFIRMADO, textoDoAlerta } from "@/lib/meus-dados/mensagens-erro";

export const metadata: Metadata = { title: "Meus dados" };

type Parametros = { alerta?: string; limite?: string; ate?: string; formato?: string; confirmado?: string };

export default async function PaginaMeusDados({ searchParams }: { searchParams: Promise<Parametros> }) {
  const perfil = await exigirAcesso("/meus-dados");
  const parametros = await searchParams;
  // Uma chamada ao banco: a mesma resposta alimenta a tela (e, na rota de download, os arquivos).
  const resposta = await lerMeusDados();
  const doc = montarDocumento(resposta);
  const biblia = resposta.biblia;

  const alerta = lerAlerta(parametros);
  const formatoMarcado = parametros.confirmado === "1" && formatoValido(parametros.formato) ? parametros.formato : null;

  return (
    <Pagina>
      {perfil.situacao !== "aprovado" && (
        <Link href={rotaDaSituacao(perfil.situacao)} className="inline-flex min-h-11 items-center text-base font-medium text-marca underline">
          Voltar
        </Link>
      )}
      <h1 className="text-[28px] leading-tight">Meus dados</h1>
      <p className="text-base text-tinta-suave">É isto que o app guarda sobre você. Você pode baixar uma cópia.</p>

      {alerta && <AlertaMeusDados tipo="erro" texto={textoDoAlerta(alerta)} />}
      {formatoMarcado && !alerta && <AlertaMeusDados tipo="info" texto={MSG_CONFIRMADO} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {doc.secoes.map((s) => (
            <div key={s.id} className="flex flex-col gap-4">
              <SecaoMeusDados secao={s} />
              {s.id === "biblia" && (
                <AcoesBibliaMeusDados
                  aceito={biblia.consentimento?.decisao === "aceito"}
                  temDados={Boolean(biblia.versao_padrao || biblia.posicao || biblia.marcacoes.length)}
                />
              )}
            </div>
          ))}
        </div>
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
          <BaixarCopia ultimoDownloadEm={doc.ultimoDownloadEm} formatoMarcado={formatoMarcado} />
          <section aria-labelledby="titulo-excluir" className={`${classesCartao()} flex flex-col gap-3`}>
            <h2 id="titulo-excluir" className="text-[19px] leading-snug">
              Apagar meus dados
            </h2>
            <p className="text-base text-tinta-suave">A exclusão apaga os dados descritos nesta tela.</p>
            <ExcluirConta />
          </section>
        </aside>
      </div>
    </Pagina>
  );
}
