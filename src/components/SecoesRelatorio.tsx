// As seções de números dos relatórios (feature 020), SEM estado: a tela (cliente), a impressão (servidor) e os testes usam os mesmos componentes, então os números e
// os textos são os mesmos nos três. Nenhuma seção daqui mostra pessoa (o equilíbrio das escalas é outro componente, só da tela).
import Link from "next/link";
import { BarraPercentual } from "@/components/BarraPercentual";
import { CartaoNumero, GradeDeNumeros } from "@/components/CartaoNumero";
import { Etiqueta } from "@/components/base/Etiqueta";
import { TabelaEmpilhavel } from "@/components/TabelaEmpilhavel";
import { formatarData } from "@/lib/relatorios/periodo";
import { NUMEROS, TEXTOS, textoTotalConclusao, textoTotalQuiz } from "@/lib/relatorios/texto";
import type { ConsultaDisponibilidade, Estudos, Pendencia, Resumo } from "@/lib/relatorios/tipos";

function Secao({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 print:break-inside-avoid-page">
      <h2 id={id} className="font-titulo text-[21px] leading-snug">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

const totalDeEscalas = (r: Resumo) => r.escalas.publicadas + r.escalas.canceladas + r.escalas.rascunho;

/** Escalas, vagas, respostas e pedidos de troca. Sem escalas no período: uma explicação, e não uma fileira de zeros. */
export function SecaoEscalas({ resumo, de, ate }: { resumo: Resumo; de: string; ate: string }) {
  const sem = totalDeEscalas(resumo) === 0;
  const r = resumo.respostas;
  return (
    <>
      <Secao id="titulo-escalas" titulo="Escalas">
        {sem ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave" data-testid="sem-escalas">
            {TEXTOS.semEscalas(formatarData(de), formatarData(ate))}
          </p>
        ) : (
          <>
            <GradeDeNumeros rotulo="Escalas no período">
              <CartaoNumero nome={NUMEROS.publicadas.nome} valor={resumo.escalas.publicadas} formula={NUMEROS.publicadas.formula} />
              <CartaoNumero nome={NUMEROS.canceladas.nome} valor={resumo.escalas.canceladas} formula={NUMEROS.canceladas.formula} />
              <CartaoNumero nome={NUMEROS.rascunho.nome} valor={resumo.escalas.rascunho} formula={NUMEROS.rascunho.formula} />
            </GradeDeNumeros>
            <GradeDeNumeros rotulo="Vagas das escalas publicadas">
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
            </GradeDeNumeros>
            <GradeDeNumeros rotulo="Respostas às escalas">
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
            </GradeDeNumeros>
          </>
        )}
      </Secao>
      <Secao id="titulo-trocas" titulo="Pedidos de troca">
        {resumo.trocas.feitos === 0 ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">{TEXTOS.semTrocas}</p>
        ) : (
          <GradeDeNumeros rotulo="Pedidos de troca no período">
            <CartaoNumero nome={NUMEROS.trocasFeitos.nome} valor={resumo.trocas.feitos} formula={NUMEROS.trocasFeitos.formula} />
            <CartaoNumero nome={NUMEROS.trocasResolvidos.nome} valor={resumo.trocas.resolvidos} formula={NUMEROS.trocasResolvidos.formula} />
            <CartaoNumero
              nome={NUMEROS.trocasAbertos.nome}
              valor={resumo.trocas.em_aberto}
              formula={NUMEROS.trocasAbertos.formula}
              tom={resumo.trocas.em_aberto > 0 ? "atencao" : "normal"}
            />
            <CartaoNumero nome={NUMEROS.trocasRecusados.nome} valor={resumo.trocas.recusados} formula={NUMEROS.trocasRecusados.formula} />
          </GradeDeNumeros>
        )}
      </Secao>
    </>
  );
}

export function SecaoPessoas({ resumo }: { resumo: Resumo }) {
  const p = resumo.pessoas;
  return (
    <Secao id="titulo-pessoas" titulo="Pessoas do ministério">
      <GradeDeNumeros rotulo="Pessoas do ministério">
        <CartaoNumero nome={NUMEROS.ativos.nome} valor={p.ativos} formula={NUMEROS.ativos.formula} />
        <CartaoNumero nome={NUMEROS.pedidosEntrada.nome} valor={p.pedidos_pendentes} formula={NUMEROS.pedidosEntrada.formula} tom={p.pedidos_pendentes > 0 ? "atencao" : "normal"} />
        <CartaoNumero nome={NUMEROS.entradas.nome} valor={p.entradas} formula={NUMEROS.entradas.formula} />
        <CartaoNumero nome={NUMEROS.saidas.nome} valor={p.saidas} formula={NUMEROS.saidas.formula} />
      </GradeDeNumeros>
      <p className="text-sm text-tinta-suave">{TEXTOS.notaSaidas}</p>
    </Secao>
  );
}

/** Escalas dos próximos 14 dias com vaga sem pessoa ou resposta pendente, com atalho para a escala. `comLinks` falso na impressão. */
export function SecaoPendencias({ pendencias, comLinks = true }: { pendencias: Pendencia[]; comLinks?: boolean }) {
  return (
    <Secao id="titulo-pendencias" titulo="Para agir: escalas dos próximos 14 dias">
      <TabelaEmpilhavel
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
    </Secao>
  );
}

export function SecaoDisponibilidade({ consultas, ministerioId, comLinks = true }: { consultas: ConsultaDisponibilidade[]; ministerioId: string; comLinks?: boolean }) {
  return (
    <Secao id="titulo-disponibilidade" titulo="Consultas de disponibilidade">
      <TabelaEmpilhavel
        legenda="Consultas de disponibilidade abertas e encerradas no período"
        vazio={TEXTOS.semConsultas}
        colunas={[
          { chave: "consulta", titulo: "Consulta" },
          { chave: "situacao", titulo: "Situação" },
          { chave: "respondeu", titulo: "Percentual que respondeu" },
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
    </Secao>
  );
}

export function SecaoEstudos({ estudos }: { estudos: Estudos }) {
  const vazio = estudos.estudos.length + estudos.trilhas.length + estudos.quizzes.length === 0;
  return (
    <Secao id="titulo-estudos" titulo="Estudos, trilhas e quiz">
      {vazio ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">{TEXTOS.semEstudos}</p>
      ) : (
        <TabelaEmpilhavel
          legenda="Totais de estudos, trilhas e quizzes do ministério, sem identificar ninguém"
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
      )}
    </Secao>
  );
}
