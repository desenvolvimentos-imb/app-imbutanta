// As seções de números dos relatórios (feature 020), SEM estado: a tela (cliente), a impressão (servidor) e os testes usam os mesmos componentes, então os números e
// os textos são os mesmos nos três. Nenhuma seção daqui mostra pessoa (o equilíbrio das escalas é outro componente, só da tela).
// 028: todos os cartões-resumo vão numa única faixa no topo (`NumerosDoRelatorio`); as seções que sobram são só tabelas, cada uma no seu envelope.
import Link from "next/link";
import { BarraPercentual } from "@/components/BarraPercentual";
import { CartaoNumero } from "@/components/CartaoNumero";
import { Etiqueta } from "@/components/base/Etiqueta";
import { FaixaDeCartoes, GrupoDaFaixa, TituloDoGrupo } from "@/components/padroes/FaixaDeCartoes";
import { TabelaEmpilhavel } from "@/components/TabelaEmpilhavel";
import { formatarData } from "@/lib/relatorios/periodo";
import { NUMEROS, TEXTOS, textoTotalConclusao, textoTotalQuiz } from "@/lib/relatorios/texto";
import type { ConsultaDisponibilidade, Estudos, Pendencia, Resumo } from "@/lib/relatorios/tipos";

const totalDeEscalas = (r: Resumo) => r.escalas.publicadas + r.escalas.canceladas + r.escalas.rascunho;

// Mensagem de "nada neste período" dentro da faixa: ocupa a linha inteira no computador.
const AVISO = "rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave md:basis-full print:basis-auto";

/** A faixa única de cartões: escalas, vagas, respostas, pedidos de troca e pessoas. No celular e na impressão, cada assunto volta com o seu título e a sua grade. */
export function NumerosDoRelatorio({ resumo, de, ate }: { resumo: Resumo; de: string; ate: string }) {
  const semEscalas = totalDeEscalas(resumo) === 0;
  const semTrocas = resumo.trocas.feitos === 0;
  const r = resumo.respostas;
  const p = resumo.pessoas;
  const total = (semEscalas ? 0 : 10) + (semTrocas ? 0 : 4) + 4;
  return (
    <FaixaDeCartoes total={total} rotulo="Números do período">
      <TituloDoGrupo>Escalas</TituloDoGrupo>
      {semEscalas ? (
        <p className={AVISO} data-testid="sem-escalas">
          {TEXTOS.semEscalas(formatarData(de), formatarData(ate))}
        </p>
      ) : (
        <>
          <GrupoDaFaixa rotulo="Escalas no período">
            <CartaoNumero nome={NUMEROS.publicadas.nome} valor={resumo.escalas.publicadas} formula={NUMEROS.publicadas.formula} />
            <CartaoNumero nome={NUMEROS.canceladas.nome} valor={resumo.escalas.canceladas} formula={NUMEROS.canceladas.formula} />
            <CartaoNumero nome={NUMEROS.rascunho.nome} valor={resumo.escalas.rascunho} formula={NUMEROS.rascunho.formula} />
          </GrupoDaFaixa>
          <GrupoDaFaixa rotulo="Vagas das escalas publicadas">
            <CartaoNumero nome={NUMEROS.vagasTotal.nome} valor={resumo.vagas.total} formula={NUMEROS.vagasTotal.formula} />
            <CartaoNumero nome={NUMEROS.vagasPreenchidas.nome} valor={resumo.vagas.preenchidas} formula={NUMEROS.vagasPreenchidas.formula} />
            <CartaoNumero
              nome={NUMEROS.vagasSemPessoa.nome}
              valor={resumo.vagas.sem_pessoa}
              formula={NUMEROS.vagasSemPessoa.formula}
              tom={resumo.vagas.sem_pessoa > 0 ? "atencao" : "normal"}
            />
            <CartaoNumero
              nome={NUMEROS.vagasPercentual.nome}
              valor={resumo.vagas.percentual === null ? null : `${resumo.vagas.percentual}%`}
              formula={NUMEROS.vagasPercentual.formula}
              complemento={<BarraPercentual rotulo="Preenchido" percentual={resumo.vagas.percentual} />}
            />
          </GrupoDaFaixa>
          <GrupoDaFaixa rotulo="Respostas às escalas">
            <CartaoNumero
              nome={NUMEROS.confirmadas.nome}
              valor={r.confirmadas_pct === null ? null : `${r.confirmadas} (${r.confirmadas_pct}%)`}
              formula={NUMEROS.confirmadas.formula}
              complemento={<BarraPercentual rotulo="Confirmadas" percentual={r.confirmadas_pct} />}
            />
            <CartaoNumero
              nome={NUMEROS.pendentes.nome}
              valor={r.pendentes_pct === null ? null : `${r.pendentes} (${r.pendentes_pct}%)`}
              formula={NUMEROS.pendentes.formula}
              tom={r.pendentes > 0 ? "atencao" : "normal"}
            />
            <CartaoNumero
              nome={NUMEROS.recusadas.nome}
              valor={r.recusadas_pct === null ? null : `${r.recusadas} (${r.recusadas_pct}%)`}
              formula={NUMEROS.recusadas.formula}
            />
          </GrupoDaFaixa>
        </>
      )}

      <TituloDoGrupo>Pedidos de troca</TituloDoGrupo>
      {semTrocas ? (
        <p className={AVISO}>{TEXTOS.semTrocas}</p>
      ) : (
        <GrupoDaFaixa rotulo="Pedidos de troca no período">
          <CartaoNumero nome={NUMEROS.trocasFeitos.nome} valor={resumo.trocas.feitos} formula={NUMEROS.trocasFeitos.formula} />
          <CartaoNumero nome={NUMEROS.trocasResolvidos.nome} valor={resumo.trocas.resolvidos} formula={NUMEROS.trocasResolvidos.formula} />
          <CartaoNumero
            nome={NUMEROS.trocasAbertos.nome}
            valor={resumo.trocas.em_aberto}
            formula={NUMEROS.trocasAbertos.formula}
            tom={resumo.trocas.em_aberto > 0 ? "atencao" : "normal"}
          />
          <CartaoNumero nome={NUMEROS.trocasRecusados.nome} valor={resumo.trocas.recusados} formula={NUMEROS.trocasRecusados.formula} />
        </GrupoDaFaixa>
      )}

      <TituloDoGrupo>Pessoas do ministério</TituloDoGrupo>
      <GrupoDaFaixa rotulo="Pessoas do ministério">
        <CartaoNumero nome={NUMEROS.ativos.nome} valor={p.ativos} formula={NUMEROS.ativos.formula} />
        <CartaoNumero nome={NUMEROS.pedidosEntrada.nome} valor={p.pedidos_pendentes} formula={NUMEROS.pedidosEntrada.formula} tom={p.pedidos_pendentes > 0 ? "atencao" : "normal"} />
        <CartaoNumero nome={NUMEROS.entradas.nome} valor={p.entradas} formula={NUMEROS.entradas.formula} />
        <CartaoNumero nome={NUMEROS.saidas.nome} valor={p.saidas} formula={NUMEROS.saidas.formula} />
      </GrupoDaFaixa>
      <p className="text-sm text-tinta-suave md:basis-full print:basis-auto">{TEXTOS.notaSaidas}</p>
    </FaixaDeCartoes>
  );
}

/** Escalas dos próximos 14 dias com vaga sem pessoa ou resposta pendente, com atalho para a escala. `comLinks` falso na impressão. */
export function SecaoPendencias({ pendencias, comLinks = true, className }: { pendencias: Pendencia[]; comLinks?: boolean; className?: string }) {
  return (
    <TabelaEmpilhavel
      titulo="Para agir: escalas dos próximos 14 dias"
      idDoTitulo="titulo-pendencias"
      className={className}
      legenda="Escalas dos próximos 14 dias com vaga sem pessoa ou resposta pendente"
      vazio={TEXTOS.semPendencias}
      colunas={[
        { chave: "data", titulo: "Data" },
        { chave: "escala", titulo: "Escala" },
        { chave: "vagas", titulo: "Vagas sem pessoa" },
        { chave: "respostas", titulo: "Respostas pendentes" },
      ]}
      linhas={pendencias.map((p) => ({
        chave: p.escala_id,
        celulas: {
          data: formatarData(p.data),
          escala: comLinks ? (
            <Link href={`/ministerios/${p.ministerio_id}/escalas/${p.escala_id}`} className="text-marca underline focus:outline-3 focus:outline-offset-2 focus:outline-marca">
              {p.evento}
            </Link>
          ) : (
            p.evento
          ),
          vagas: p.vagas_sem_pessoa > 0 ? <Etiqueta tom="atencao" icone="alerta">{p.vagas_sem_pessoa} sem pessoa</Etiqueta> : "nenhuma",
          respostas: p.respostas_pendentes > 0 ? <Etiqueta tom="atencao" icone="alerta">{p.respostas_pendentes} pendentes</Etiqueta> : "nenhuma",
        },
      }))}
    />
  );
}

export function SecaoDisponibilidade({
  consultas,
  ministerioId,
  comLinks = true,
  className,
}: {
  consultas: ConsultaDisponibilidade[];
  ministerioId: string;
  comLinks?: boolean;
  className?: string;
}) {
  return (
    <TabelaEmpilhavel
      titulo="Consultas de disponibilidade"
      idDoTitulo="titulo-disponibilidade"
      className={className}
      legenda="Consultas de disponibilidade abertas e encerradas no período"
      vazio={TEXTOS.semConsultas}
      colunas={[
        { chave: "consulta", titulo: "Consulta" },
        { chave: "situacao", titulo: "Situação" },
        { chave: "respondeu", titulo: "Percentual que respondeu", numerica: true },
        { chave: "faltam", titulo: "Respostas que faltam" },
      ]}
      linhas={consultas.map((c) => ({
        chave: c.consulta_id,
        celulas: {
          consulta: comLinks ? (
            <Link href={`/ministerios/${ministerioId}/disponibilidade/${c.consulta_id}`} className="text-marca underline focus:outline-3 focus:outline-offset-2 focus:outline-marca">
              {c.titulo}
            </Link>
          ) : (
            c.titulo
          ),
          situacao: c.aberta ? "Aberta" : "Encerrada",
          respondeu: c.percentual_respondido === null ? "—" : `${c.percentual_respondido}%`,
          faltam: c.faltam === null ? "—" : c.faltam > 0 ? <Etiqueta tom="atencao" icone="alerta">faltam {c.faltam}</Etiqueta> : "nenhuma",
        },
      }))}
    />
  );
}

export function SecaoEstudos({ estudos, className }: { estudos: Estudos; className?: string }) {
  return (
    <TabelaEmpilhavel
      titulo="Estudos, trilhas e quiz"
      idDoTitulo="titulo-estudos"
      className={className}
      legenda="Totais de estudos, trilhas e quizzes do ministério, sem identificar ninguém"
      vazio={TEXTOS.semEstudos}
      colunas={[
        { chave: "nome", titulo: "Nome" },
        { chave: "tipo", titulo: "Tipo" },
        { chave: "totais", titulo: "Totais" },
      ]}
      linhas={[
        ...estudos.estudos.map((e) => ({ chave: `e-${e.id}`, celulas: { nome: e.titulo, tipo: "Estudo", totais: textoTotalConclusao(e.total) } })),
        ...estudos.trilhas.map((t) => ({ chave: `t-${t.id}`, celulas: { nome: t.nome, tipo: "Trilha", totais: textoTotalConclusao(t.total) } })),
        ...estudos.quizzes.map((q) => ({ chave: `q-${q.estudo_id}`, celulas: { nome: q.titulo, tipo: "Quiz", totais: textoTotalQuiz(q.total) } })),
      ]}
    />
  );
}
