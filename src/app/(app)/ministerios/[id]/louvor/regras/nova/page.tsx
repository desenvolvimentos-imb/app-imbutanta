import type { Metadata } from "next";
import Link from "next/link";
import { Pagina } from "@/components/padroes/Pagina";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { notFound } from "next/navigation";
import { FormularioRegraNova } from "@/components/FormularioRegraNova";
import { contextoDeValidacao } from "@/lib/louvor/dados";
import { tiposParaNovaRegra } from "@/lib/louvor/edicao-regra";
import { normalizarNome } from "@/lib/louvor/modelo-escala";
import { CATALOGO } from "@/lib/louvor/tipos-regra";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Nova regra do Louvor" };

// Nova regra (006): escolhe um tipo conhecido e preenche o formulário dele. Hoje só o limite de participações por
// função admite regras novas; os demais tipos já têm uma regra e mandam editar a existente. Um tipo que o app não
// conhece não pode ser criado aqui: exige desenvolvimento.
export default async function PaginaNovaRegra({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ tipo?: string }> }) {
  const { id } = await params;
  const { tipo } = await searchParams;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/nova`);
  const base = `/ministerios/${ministerio.id}/louvor/regras`;
  if (!conjunto.edicao || !ministerio.ativo) notFound();
  const contexto = await contextoDeValidacao(ministerio.id);
  if (!contexto) notFound();
  const tipos = tiposParaNovaRegra(conjunto.edicao.regras);

  const escolhido = tipo ? tipos.find((t) => t.chave === tipo) : undefined;
  if (tipo && (!escolhido || !escolhido.disponivel)) notFound();
  if (escolhido) {
    const funcoes = contexto.funcoes.map((f) => f.nome);
    // A função que já tem limite ativo não é sugerida de novo.
    const comLimite = new Set(conjunto.edicao.regras
      .filter((r) => r.ativa && r.tipo === "limite_participacoes" && r.parametros.escopo === "funcao")
      .map((r) => normalizarNome(String(r.parametros.funcao))));
    const funcaoInicial = funcoes.find((f) => !comLimite.has(normalizarNome(f))) ?? funcoes[0] ?? "";
    const d = CATALOGO.find((x) => x.chave === escolhido.chave)!;
    return (
      <Pagina variante="estreita">
        <Link href={`${base}/nova`} className={`${classesBotao("link")} gap-1 self-start`}><Icone nome="voltar" tamanho={20} />Escolher outro tipo</Link>
        <h1 className="text-[28px] leading-tight">Nova regra: {d.titulo}</h1>
        <FormularioRegraNova ministerioId={ministerio.id} chave={d.chave} funcoes={funcoes} funcaoInicial={funcaoInicial} />
      </Pagina>
    );
  }

  return (
    <>
      <h1 className="text-[28px] leading-tight">Nova regra</h1>
      <p className="text-base text-tinta-suave">
        Escolha o tipo de regra. Só aparecem para escolher os tipos que o app sabe executar. Um tipo novo exige
        desenvolvimento do aplicativo e não pode ser criado por aqui.
      </p>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {tipos.map((t) => (
          <li key={t.chave} className="flex flex-col gap-2 rounded-cartao border border-borda bg-superficie p-4">
            <p className="font-titulo text-lg font-extrabold text-tinta">{t.titulo}</p>
            <p className="text-base text-tinta-suave">{t.explicacao}</p>
            {t.disponivel ? (
              <Link href={`${base}/nova?tipo=${encodeURIComponent(t.chave)}`} className={classesBotao("link")}
                    aria-label={`Criar uma regra deste tipo: ${t.titulo}`}>
                Criar uma regra deste tipo
              </Link>
            ) : (
              <p className="flex items-start gap-2 text-base font-medium text-tinta-suave"><Icone nome="pausa" tamanho={20} className="mt-0.5" />{t.motivo}</p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
