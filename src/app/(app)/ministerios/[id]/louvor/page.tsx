import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { MensagemAtencao, MensagemInfo } from "@/components/MensagemErro";
import { PainelLouvor, type AtalhoDoPainel } from "@/components/PainelLouvor";
import { exigirAcesso } from "@/lib/auth/sessao";
import { SeloSituacaoMes } from "@/components/SeloSituacaoMes";
import { montarConferencia } from "@/lib/louvor/conferencia";
import {
  ErroDadosLouvor, lerConjuntoRegras, lerDadosLouvor, listarDadosApoio, ministerioTemGeracao, type RetratoLouvor,
} from "@/lib/louvor/dados";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import { normalizarNome } from "@/lib/louvor/modelo-escala";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Louvor: escalas automáticas" };

// As leituras abaixo partem juntas, antes de saber se a tela existe. Num ministério sem regras de geração o banco
// recusa as de dados (`geracao_sem_regras`): esse erro só vale se a tela existir; senão a resposta é "não encontrado".
function valorDe<T>(leitura: PromiseSettledResult<T>): T {
  if (leitura.status === "rejected") throw leitura.reason;
  return leitura.value;
}

// Falha ao ler o retrato do mês não derruba o painel: só some o selo "Mês atual" (como sempre foi).
function retratoOuNada(leitura: PromiseSettledResult<RetratoLouvor | null>): RetratoLouvor | null {
  if (leitura.status === "rejected" && leitura.reason instanceof ErroDadosLouvor) return null;
  return valorDe(leitura);
}

// Painel do Louvor. Só quem gere o ministério (líder ou administrador) e só de ministério com regras
// de geração; os demais recebem "não encontrado" sem revelar nada. O banco confere de novo.
export default async function PaginaPainelLouvor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirAcesso(`/ministerios/${id}/louvor`);

  // As cinco leituras só dependem do id da URL, então partem juntas (antes cada uma esperava a anterior). As decisões
  // `notFound()` e os erros vêm depois das respostas, na mesma ordem de antes; com um id inválido, cada leitura
  // responde vazio sem ir ao banco.
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const [achouMinisterio, achouGeracao, achouApoio, achouRetrato, achouConjunto] = await Promise.allSettled([
    obterMinisterio(id),
    ministerioTemGeracao(id),
    listarDadosApoio(id),
    lerDadosLouvor(id, primeiroDiaDoMes(hoje)),
    lerConjuntoRegras(id),
  ]);
  const ministerio = valorDe(achouMinisterio);
  if (!ministerio || !valorDe(achouGeracao)) notFound();
  const dados = valorDe(achouApoio);
  if (!dados) notFound();

  // Quem tem aptidão vocal ou de ministro mas está sem sexo informado não entra na composição vocal.
  const exigemSexo = new Set(["vocal", "ministro de louvor"]);
  const semSexo = dados.participantes.filter(
    (p) => p.sexo === null && p.aptidoes.some((a) => exigemSexo.has(normalizarNome(a.funcao))),
  ).length;

  // Situação do mês atual (as escalas atuais): "sem pendências", "com exceções do líder" ou "com pendências".
  let situacao = null;
  let vagasEmAberto = 0;
  const retrato = retratoOuNada(achouRetrato);
  if (retrato) {
    const conferencia = montarConferencia(retrato.dados);
    situacao = conferencia.situacao;
    vagasEmAberto = conferencia.vagasEmAberto.length;
  }

  const conjunto = valorDe(achouConjunto);
  const base = `/ministerios/${ministerio.id}/louvor`;
  const atalhos: AtalhoDoPainel[] = [
    ...(ministerio.ativo
      ? [{ href: `${base}/gerar`, titulo: "Gerar escalas", descricao: "Cria rascunhos a partir de uma consulta de disponibilidade", destaque: true, grupo: "montar" as const }]
      : []),
    { href: `${base}/conferencia`, titulo: "Conferência do mês", descricao: "Regras descumpridas e preferências flexibilizadas, a partir das escalas atuais", grupo: "montar" },
    { href: `${base}/limitacoes`, titulo: "Limitações da última geração", descricao: "O que não foi possível preencher, por data, e por quê", grupo: "configurar" },
    { href: `${base}/relatorio`, titulo: "Relatório de participações", descricao: "Todos os participantes do mês, com observações", grupo: "montar" },
    {
      href: `${base}/regras`, titulo: "Regras do Louvor", selo: conjunto?.edicao ? "Em edição" : undefined,
      descricao: "As regras que o gerador segue: veja, edite, teste e publique", grupo: "configurar",
    },
    { href: `${base}/cadastros`, titulo: "Cadastros de apoio", descricao: "Sexo, grupos familiares, dependências e exceções de acúmulo", grupo: "configurar" },
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight">Escalas automáticas</h1>
        <p className="text-base text-tinta-suave">Gere uma sugestão de escala a partir da disponibilidade e revise como qualquer outra escala.</p>
        <p><Etiqueta>{ministerio.nome}</Etiqueta></p>
      </div>
      {!ministerio.ativo && <MensagemInfo texto="Ministério desativado: só é possível consultar." />}
      {situacao && (
        <section aria-labelledby="titulo-situacao-mes" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
          <h2 id="titulo-situacao-mes" className="text-lg">Mês atual</h2>
          <div><SeloSituacaoMes situacao={situacao} /></div>
          {vagasEmAberto > 0 && (
            <MensagemAtencao texto={`${vagasEmAberto === 1 ? "1 vaga em aberto" : `${vagasEmAberto} vagas em aberto`} nas escalas do mês.`} />
          )}
        </section>
      )}
      <PainelLouvor atalhos={atalhos} semSexo={semSexo} />
    </>
  );
}
